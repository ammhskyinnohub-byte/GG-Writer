import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { BrandKnowledgeHub } from './components/BrandKnowledgeHub';
import { ContentLibrary } from './components/ContentLibrary';
import { ContentStudio } from './components/ContentStudio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  auth,
  createBrandProfile,
  createBrandSource,
  deleteBrandProfile,
  deleteBrandSource,
  deleteGeneratedContent,
  fetchBrandProfiles,
  fetchBrandSources,
  fetchGeneratedContents,
  saveGeneratedContent,
  signInWithGoogle,
  signOutUser,
  syncUserProfile,
  toggleContentFavorite,
  updateBrandProfile,
  updateBrandSource,
  updateGeneratedContentText,
} from './lib/firebase';
import type {
  BrandProfile,
  BrandProfileInput,
  BrandSource,
  BrandSourceInput,
  ContentLength,
  DraftContentResult,
  GeneratedContent,
  StudioTab,
} from './types/studio';

function StudioWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeTab, setActiveTab] = useState<StudioTab>('studio');
  const [brands, setBrands] = useState<BrandProfile[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const [sourcesByBrand, setSourcesByBrand] = useState<Record<string, BrandSource[]>>({});
  const [contents, setContents] = useState<GeneratedContent[]>([]);
  const [loadedContent, setLoadedContent] = useState<GeneratedContent | null>(null);

  const [isSavingBrand, setIsSavingBrand] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadUserWorkspace = useCallback(async (uid: string) => {
    const [loadedBrands, loadedContents] = await Promise.all([
      fetchBrandProfiles(uid),
      fetchGeneratedContents(uid),
    ]);
    setBrands(loadedBrands);
    setContents(loadedContents);
    setSelectedBrandId((prev) => {
      if (prev && loadedBrands.some((b) => b.id === prev)) return prev;
      return loadedBrands[0]?.id || '';
    });
  }, []);

  const loadSourcesForBrand = useCallback(async (uid: string, profileId: string) => {
    if (!profileId || profileId.startsWith('local_')) return;
    const loadedSources = await fetchBrandSources(uid, profileId);
    setSourcesByBrand((prev) => ({
      ...prev,
      [profileId]: loadedSources,
    }));
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          await syncUserProfile(nextUser);
          await loadUserWorkspace(nextUser.uid);
        } catch (err) {
          console.error('Failed loading user workspace:', err);
        }
      } else {
        setContents([]);
      }
    });
    return unsubscribe;
  }, [loadUserWorkspace]);

  // Lazy-fetch sources for the currently selected BrandProfile
  useEffect(() => {
    if (!authReady || !user || !selectedBrandId || selectedBrandId.startsWith('local_')) return;
    if (sourcesByBrand[selectedBrandId]) return;
    void loadSourcesForBrand(user.uid, selectedBrandId).catch((err) => {
      console.error('Failed loading brand sources:', err);
    });
  }, [authReady, user, selectedBrandId, sourcesByBrand, loadSourcesForBrand]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      const signedInUser = await signInWithGoogle();
      // Migrate any local unsaved guest brands & attached sources into Firestore automatically on sign-in
      const localDraftBrands = brands.filter((b) => b.id.startsWith('local_'));
      if (localDraftBrands.length > 0) {
        for (const draft of localDraftBrands) {
          const createdBrand = await createBrandProfile(signedInUser.uid, {
            brandName: draft.brandName,
            industry: draft.industry,
            brandStory: draft.brandStory,
            targetAudience: draft.targetAudience,
            productsAndUsp: draft.productsAndUsp,
            pricingAndOffers: draft.pricingAndOffers,
            contactAndCta: draft.contactAndCta,
            voiceGuidelines: draft.voiceGuidelines,
            defaultHashtags: draft.defaultHashtags,
          });
          const localSources = sourcesByBrand[draft.id] || [];
          for (const src of localSources) {
            await createBrandSource(signedInUser.uid, createdBrand.id, {
              sourceType: src.sourceType,
              title: src.title,
              sourceUrl: src.sourceUrl,
              fileName: src.fileName,
              mimeType: src.mimeType,
              fileSizeBytes: src.fileSizeBytes,
              summary: src.summary,
              extractedContent: src.extractedContent,
            });
          }
        }
      }
      setSourcesByBrand({});
      await loadUserWorkspace(signedInUser.uid);
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : String(err || '');
      if (rawMessage.includes('auth/unauthorized-domain')) {
        const currentHost = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setAuthError(
          `လက်ရှိ Domain (${currentHost}) ကို Firebase Authentication ထဲတွင် ခွင့်ပြုထားခြင်း (Authorized Domain) မရှိသေးပါ။ Firebase Console → Authentication → Settings → Authorized domains ထဲတွင် "${currentHost}" ကို ထည့်သွင်းပေးပါ။`
        );
      } else if (rawMessage.includes('auth/popup-closed-by-user')) {
        setAuthError('Google Sign-In Window ကို ပိတ်လိုက်ပါသည်။ ထပ်မံကြိုးစားကြည့်ပါ။');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Google Sign-In မအောင်မြင်ပါ။');
      }
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setBrands([]);
    setSelectedBrandId('');
    setSourcesByBrand({});
    setContents([]);
  };

  const handleSaveBrand = async (
    input: BrandProfileInput,
    existingId?: string,
    pendingSources: BrandSourceInput[] = []
  ): Promise<BrandProfile | void> => {
    setIsSavingBrand(true);
    try {
      if (user) {
        if (existingId && !existingId.startsWith('local_')) {
          await updateBrandProfile(existingId, input);
          for (const src of pendingSources) {
            await createBrandSource(user.uid, existingId, src);
          }
          await Promise.all([
            loadUserWorkspace(user.uid),
            loadSourcesForBrand(user.uid, existingId),
          ]);
          setSelectedBrandId(existingId);
          return brands.find((b) => b.id === existingId);
        } else {
          const created = await createBrandProfile(user.uid, input);
          for (const src of pendingSources) {
            await createBrandSource(user.uid, created.id, src);
          }
          await Promise.all([
            loadUserWorkspace(user.uid),
            loadSourcesForBrand(user.uid, created.id),
          ]);
          setSelectedBrandId(created.id);
          return created;
        }
      } else {
        const id = existingId || `local_${Date.now()}`;
        const localRecord: BrandProfile = {
          id,
          ownerId: 'local',
          ...input,
        };
        setBrands((prev) => {
          const exists = prev.some((b) => b.id === id);
          return exists ? prev.map((b) => (b.id === id ? localRecord : b)) : [localRecord, ...prev];
        });
        if (pendingSources.length > 0) {
          setSourcesByBrand((prev) => ({
            ...prev,
            [id]: pendingSources.map((s, idx) => ({
              id: `local_src_${Date.now()}_${idx}`,
              ownerId: 'local',
              brandProfileId: id,
              ...s,
            })),
          }));
        }
        setSelectedBrandId(id);
        return localRecord;
      }
    } finally {
      setIsSavingBrand(false);
    }
  };

  const handleDeleteBrand = async (brandId: string) => {
    if (user && !brandId.startsWith('local_')) {
      await deleteBrandProfile(user.uid, brandId);
      setSourcesByBrand((prev) => {
        const next = { ...prev };
        delete next[brandId];
        return next;
      });
      await loadUserWorkspace(user.uid);
    } else {
      setBrands((prev) => prev.filter((b) => b.id !== brandId));
      setSourcesByBrand((prev) => {
        const next = { ...prev };
        delete next[brandId];
        return next;
      });
      if (selectedBrandId === brandId) setSelectedBrandId('');
    }
  };

  const handleAddBrandSource = async (
    profileId: string,
    input: BrandSourceInput
  ): Promise<BrandSource> => {
    if (user && !profileId.startsWith('local_')) {
      const created = await createBrandSource(user.uid, profileId, input);
      await loadSourcesForBrand(user.uid, profileId);
      return created;
    }
    const localSource: BrandSource = {
      id: `local_src_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ownerId: 'local',
      brandProfileId: profileId,
      ...input,
    };
    setSourcesByBrand((prev) => ({
      ...prev,
      [profileId]: [localSource, ...(prev[profileId] || [])],
    }));
    return localSource;
  };

  const handleUpdateBrandSource = async (
    profileId: string,
    sourceId: string,
    updates: { title: string; summary: string; extractedContent: string }
  ) => {
    if (user && !profileId.startsWith('local_') && !sourceId.startsWith('local_src_')) {
      await updateBrandSource(profileId, sourceId, updates);
      await loadSourcesForBrand(user.uid, profileId);
      return;
    }
    setSourcesByBrand((prev) => ({
      ...prev,
      [profileId]: (prev[profileId] || []).map((s) =>
        s.id === sourceId ? { ...s, ...updates } : s
      ),
    }));
  };

  const handleDeleteBrandSource = async (profileId: string, sourceId: string) => {
    if (user && !profileId.startsWith('local_') && !sourceId.startsWith('local_src_')) {
      await deleteBrandSource(profileId, sourceId);
      await loadSourcesForBrand(user.uid, profileId);
      return;
    }
    setSourcesByBrand((prev) => ({
      ...prev,
      [profileId]: (prev[profileId] || []).filter((s) => s.id !== sourceId),
    }));
  };

  const handleSaveContent = async (payload: {
    brandProfileId: string;
    brandNameSnapshot: string;
    topic: string;
    platform: string;
    writingStyle: string;
    tone: string;
    length: ContentLength;
    draft: DraftContentResult;
    existingContentId?: string;
  }): Promise<string | void> => {
    if (!user) {
      await handleSignIn();
      return;
    }

    if (payload.existingContentId) {
      await updateGeneratedContentText(payload.existingContentId, {
        title: payload.draft.title,
        hook: payload.draft.hook,
        body: payload.draft.body,
        cta: payload.draft.cta,
        hashtags: payload.draft.hashtags,
      });
      await loadUserWorkspace(user.uid);
      return payload.existingContentId;
    }

    const safeBrandProfileId = payload.brandProfileId.startsWith('local_')
      ? ''
      : payload.brandProfileId;

    const created = await saveGeneratedContent(user.uid, {
      brandProfileId: safeBrandProfileId,
      brandNameSnapshot: payload.brandNameSnapshot,
      title: payload.draft.title,
      topic: payload.topic,
      platform: payload.platform,
      writingStyle: payload.writingStyle,
      tone: payload.tone,
      length: payload.length,
      hashtags: payload.draft.hashtags,
      hook: payload.draft.hook,
      body: payload.draft.body,
      cta: payload.draft.cta,
    });
    await loadUserWorkspace(user.uid);
    return created.id;
  };

  const handleToggleFavorite = async (contentId: string, nextValue: boolean) => {
    if (!user) return;
    await toggleContentFavorite(contentId, nextValue);
    setContents((prev) =>
      prev.map((c) => (c.id === contentId ? { ...c, isFavorite: nextValue } : c))
    );
  };

  const handleDeleteContent = async (contentId: string) => {
    if (!user) return;
    await deleteGeneratedContent(contentId);
    setContents((prev) => prev.filter((c) => c.id !== contentId));
  };

  const activeBrandSources = selectedBrandId ? sourcesByBrand[selectedBrandId] || [] : [];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F2] text-[#141416] pb-20 md:pb-0">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        authLoading={!authReady}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        brandCount={brands.length}
        libraryCount={contents.length}
      />

      {authError && (
        <div className="max-w-[1380px] mx-auto w-full px-4 sm:px-8 pt-4">
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900 leading-relaxed">
            {authError}
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'studio' && (
          <ContentStudio
            brands={brands}
            selectedBrandId={selectedBrandId}
            brandSources={activeBrandSources}
            onSelectBrand={setSelectedBrandId}
            onGoToBrands={() => setActiveTab('brands')}
            onSaveContent={handleSaveContent}
            loadedContent={loadedContent}
            onClearLoadedContent={() => setLoadedContent(null)}
            isSignedIn={Boolean(user)}
            onRequestSignIn={handleSignIn}
          />
        )}

        {activeTab === 'brands' && (
          <BrandKnowledgeHub
            brands={brands}
            selectedBrandId={selectedBrandId}
            brandSources={activeBrandSources}
            isSignedIn={Boolean(user)}
            isSaving={isSavingBrand}
            onSelectBrand={setSelectedBrandId}
            onSaveBrand={handleSaveBrand}
            onDeleteBrand={handleDeleteBrand}
            onAddBrandSource={handleAddBrandSource}
            onUpdateBrandSource={handleUpdateBrandSource}
            onDeleteBrandSource={handleDeleteBrandSource}
            onWriteWithBrand={(brandId) => {
              setSelectedBrandId(brandId);
              setActiveTab('studio');
            }}
            onRequestSignIn={handleSignIn}
          />
        )}

        {activeTab === 'library' && (
          <ContentLibrary
            contents={contents}
            brands={brands}
            isSignedIn={Boolean(user)}
            onRequestSignIn={handleSignIn}
            onLoadIntoStudio={(content) => {
              setLoadedContent(content);
              setActiveTab('studio');
            }}
            onToggleFavorite={handleToggleFavorite}
            onDeleteContent={handleDeleteContent}
          />
        )}
      </main>

      <footer className="border-t border-zinc-200/90 py-5 px-4 sm:px-8 mt-8">
        <div className="max-w-[1380px] mx-auto flex items-center justify-between gap-4 text-xs text-zinc-500">
          <span className="font-medium text-zinc-700">Kalaung Studio</span>
          <span>Myanmar Creative Content Studio</span>
        </div>
      </footer>

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudioWorkspace />
    </ErrorBoundary>
  );
}
