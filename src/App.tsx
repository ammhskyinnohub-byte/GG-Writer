import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { BrandKnowledgeHub } from './components/BrandKnowledgeHub';
import { ApiKeyModal } from './components/ApiKeyModal';
import { ContentCalendar } from './components/ContentCalendar';
import { ContentLibrary } from './components/ContentLibrary';
import { ContentStudio } from './components/ContentStudio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { OfflineIndicator } from './components/OfflineIndicator';
import { StudioHome } from './components/StudioHome';
import { WritingStyleHub } from './components/WritingStyleHub';
import { useTheme } from './hooks/useTheme';
import {
  auth,
  createBrandProfile,
  createBrandSource,
  createCalendarEntry,
  createWritingStyleProfile,
  createWritingStyleSource,
  deleteBrandProfile,
  deleteBrandSource,
  deleteCalendarEntry,
  deleteGeneratedContent,
  deleteWritingStyleProfile,
  deleteWritingStyleSource,
  fetchBrandProfiles,
  fetchBrandSources,
  fetchCalendarEntries,
  fetchGeneratedContents,
  fetchWritingStyleProfiles,
  fetchWritingStyleSources,
  saveGeneratedContent,
  signInWithGoogle,
  signOutUser,
  syncUserProfile,
  toggleContentFavorite,
  updateBrandProfile,
  updateBrandSource,
  updateCalendarEntry,
  updateCalendarEntryStatus,
  updateGeneratedContentText,
  updateWritingStyleProfile,
  updateWritingStyleSource,
} from './lib/firebase';
import type {
  BrandProfile,
  BrandProfileInput,
  BrandSource,
  BrandSourceInput,
  CalendarEntry,
  CalendarEntryInput,
  CalendarStatus,
  ContentLength,
  DraftContentResult,
  GeneratedContent,
  StudioTab,
  WritingStyleProfile,
  WritingStyleProfileInput,
  WritingStyleSource,
  WritingStyleSourceInput,
} from './types/studio';

function StudioWorkspace() {
  const { isDark, toggleTheme } = useTheme();

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeTab, setActiveTab] = useState<StudioTab>('home');
  const [brands, setBrands] = useState<BrandProfile[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const [sourcesByBrand, setSourcesByBrand] = useState<Record<string, BrandSource[]>>({});
  const [styleProfiles, setStyleProfiles] = useState<WritingStyleProfile[]>([]);
  const [selectedStyleId, setSelectedStyleId] = useState<string>('');
  const [sourcesByStyle, setSourcesByStyle] = useState<Record<string, WritingStyleSource[]>>({});
  const [contents, setContents] = useState<GeneratedContent[]>([]);
  const [calendarEntries, setCalendarEntries] = useState<CalendarEntry[]>([]);
  const [loadedContent, setLoadedContent] = useState<GeneratedContent | null>(null);
  const [loadedCalendarBrief, setLoadedCalendarBrief] = useState<CalendarEntry | null>(null);
  const [quickPromptRequest, setQuickPromptRequest] = useState<{
    id: number;
    prompt: string;
  } | null>(null);

  const [isSavingBrand, setIsSavingBrand] = useState(false);
  const [isSavingStyle, setIsSavingStyle] = useState(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadUserWorkspace = useCallback(async (uid: string) => {
    const [loadedBrands, loadedStyles, loadedContents, loadedCalendar] = await Promise.all([
      fetchBrandProfiles(uid),
      fetchWritingStyleProfiles(uid),
      fetchGeneratedContents(uid),
      fetchCalendarEntries(uid),
    ]);
    setBrands(loadedBrands);
    setStyleProfiles(loadedStyles);
    setContents(loadedContents);
    setCalendarEntries(loadedCalendar);
    setSelectedBrandId((prev) => {
      if (prev && loadedBrands.some((b) => b.id === prev)) return prev;
      return loadedBrands[0]?.id || '';
    });
    setSelectedStyleId((prev) => {
      if (prev && loadedStyles.some((p) => p.id === prev)) return prev;
      return loadedStyles[0]?.id || '';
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

  const loadSourcesForStyle = useCallback(async (uid: string, styleProfileId: string) => {
    if (!styleProfileId || styleProfileId.startsWith('local_')) return;
    const loadedSources = await fetchWritingStyleSources(uid, styleProfileId);
    setSourcesByStyle((prev) => ({
      ...prev,
      [styleProfileId]: loadedSources,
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

  // Lazy-fetch sources for the currently selected WritingStyleProfile
  useEffect(() => {
    if (!authReady || !user || !selectedStyleId || selectedStyleId.startsWith('local_')) return;
    if (sourcesByStyle[selectedStyleId]) return;
    void loadSourcesForStyle(user.uid, selectedStyleId).catch((err) => {
      console.error('Failed loading writing style sources:', err);
    });
  }, [authReady, user, selectedStyleId, sourcesByStyle, loadSourcesForStyle]);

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
      // Migrate any local guest writing styles & sample sources into Firestore automatically on sign-in
      const localDraftStyles = styleProfiles.filter((p) => p.id.startsWith('local_'));
      if (localDraftStyles.length > 0) {
        for (const draft of localDraftStyles) {
          const createdStyle = await createWritingStyleProfile(signedInUser.uid, {
            profileName: draft.profileName,
            authorBio: draft.authorBio,
            toneAndCadence: draft.toneAndCadence,
            sampleTexts: draft.sampleTexts,
          });
          const localSources = sourcesByStyle[draft.id] || [];
          for (const src of localSources) {
            await createWritingStyleSource(signedInUser.uid, createdStyle.id, {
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
      const localCalEntries = calendarEntries.filter((e) => e.id.startsWith('local_cal_'));
      for (const entry of localCalEntries) {
        await createCalendarEntry(signedInUser.uid, {
          brandProfileId: entry.brandProfileId.startsWith('local_') ? '' : entry.brandProfileId,
          brandNameSnapshot: entry.brandNameSnapshot,
          scheduledDate: entry.scheduledDate,
          title: entry.title,
          topic: entry.topic,
          platform: entry.platform,
          writingStyle: entry.writingStyle,
          status: entry.status,
          notes: entry.notes,
          linkedContentId: '',
        });
      }
      setSourcesByBrand({});
      setSourcesByStyle({});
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
    setStyleProfiles([]);
    setSelectedStyleId('');
    setSourcesByStyle({});
    setContents([]);
    setCalendarEntries([]);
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

  const handleSaveStyle = async (
    input: WritingStyleProfileInput,
    existingId?: string,
    pendingSources: WritingStyleSourceInput[] = []
  ): Promise<WritingStyleProfile | void> => {
    setIsSavingStyle(true);
    try {
      if (user) {
        if (existingId && !existingId.startsWith('local_')) {
          await updateWritingStyleProfile(existingId, input);
          await Promise.all([
            loadUserWorkspace(user.uid),
            loadSourcesForStyle(user.uid, existingId),
          ]);
          setSelectedStyleId(existingId);
          return {
            id: existingId,
            ownerId: user.uid,
            ...input,
          };
        } else {
          const created = await createWritingStyleProfile(user.uid, input);
          for (const src of pendingSources) {
            await createWritingStyleSource(user.uid, created.id, src);
          }
          await Promise.all([
            loadUserWorkspace(user.uid),
            loadSourcesForStyle(user.uid, created.id),
          ]);
          setSelectedStyleId(created.id);
          return created;
        }
      } else {
        const id = existingId || `local_style_${Date.now()}`;
        const localRecord: WritingStyleProfile = {
          id,
          ownerId: 'local',
          ...input,
        };
        setStyleProfiles((prev) => {
          const exists = prev.some((p) => p.id === id);
          return exists ? prev.map((p) => (p.id === id ? localRecord : p)) : [localRecord, ...prev];
        });
        if (pendingSources.length > 0 && !existingId) {
          setSourcesByStyle((prev) => ({
            ...prev,
            [id]: pendingSources.map((s, idx) => ({
              id: `local_wsrc_${Date.now()}_${idx}`,
              ownerId: 'local',
              styleProfileId: id,
              ...s,
            })),
          }));
        }
        setSelectedStyleId(id);
        return localRecord;
      }
    } finally {
      setIsSavingStyle(false);
    }
  };

  const handleDeleteStyle = async (styleId: string) => {
    if (user && !styleId.startsWith('local_')) {
      await deleteWritingStyleProfile(user.uid, styleId);
      setSourcesByStyle((prev) => {
        const next = { ...prev };
        delete next[styleId];
        return next;
      });
      await loadUserWorkspace(user.uid);
    } else {
      setStyleProfiles((prev) => prev.filter((p) => p.id !== styleId));
      setSourcesByStyle((prev) => {
        const next = { ...prev };
        delete next[styleId];
        return next;
      });
      if (selectedStyleId === styleId) setSelectedStyleId('');
    }
  };

  const handleAddStyleSource = async (
    profileId: string,
    input: WritingStyleSourceInput
  ): Promise<WritingStyleSource> => {
    if (user && !profileId.startsWith('local_')) {
      const created = await createWritingStyleSource(user.uid, profileId, input);
      await loadSourcesForStyle(user.uid, profileId);
      return created;
    }
    const localSource: WritingStyleSource = {
      id: `local_wsrc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ownerId: 'local',
      styleProfileId: profileId,
      ...input,
    };
    setSourcesByStyle((prev) => ({
      ...prev,
      [profileId]: [localSource, ...(prev[profileId] || [])],
    }));
    return localSource;
  };

  const handleUpdateStyleSource = async (
    profileId: string,
    sourceId: string,
    updates: { title: string; summary: string; extractedContent: string }
  ) => {
    if (user && !profileId.startsWith('local_') && !sourceId.startsWith('local_wsrc_')) {
      await updateWritingStyleSource(profileId, sourceId, updates);
      await loadSourcesForStyle(user.uid, profileId);
      return;
    }
    setSourcesByStyle((prev) => ({
      ...prev,
      [profileId]: (prev[profileId] || []).map((s) =>
        s.id === sourceId ? { ...s, ...updates } : s
      ),
    }));
  };

  const handleDeleteStyleSource = async (profileId: string, sourceId: string) => {
    if (user && !profileId.startsWith('local_') && !sourceId.startsWith('local_wsrc_')) {
      await deleteWritingStyleSource(profileId, sourceId);
      await loadSourcesForStyle(user.uid, profileId);
      return;
    }
    setSourcesByStyle((prev) => ({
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
    calendarEntryId?: string;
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

    if (payload.calendarEntryId && !payload.calendarEntryId.startsWith('local_cal_')) {
      const targetEntry = calendarEntries.find((e) => e.id === payload.calendarEntryId);
      if (targetEntry) {
        await updateCalendarEntry(targetEntry.id, {
          brandProfileId: targetEntry.brandProfileId,
          brandNameSnapshot: targetEntry.brandNameSnapshot,
          scheduledDate: targetEntry.scheduledDate,
          title: targetEntry.title,
          topic: targetEntry.topic,
          platform: targetEntry.platform,
          writingStyle: targetEntry.writingStyle,
          status: targetEntry.status === 'published' ? 'published' : 'ready',
          notes: targetEntry.notes,
          linkedContentId: created.id,
        });
      }
    }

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

  const handleCreateCalendarEntry = async (input: CalendarEntryInput): Promise<CalendarEntry> => {
    if (user) {
      const safeBrandId = input.brandProfileId.startsWith('local_') ? '' : input.brandProfileId;
      const created = await createCalendarEntry(user.uid, {
        ...input,
        brandProfileId: safeBrandId,
      });
      setCalendarEntries((prev) =>
        [...prev, created].sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
      );
      return created;
    }
    const localEntry: CalendarEntry = {
      id: `local_cal_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ownerId: 'local',
      ...input,
    };
    setCalendarEntries((prev) =>
      [...prev, localEntry].sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
    );
    return localEntry;
  };

  const handleUpdateCalendarEntry = async (entryId: string, input: CalendarEntryInput) => {
    if (user && !entryId.startsWith('local_cal_')) {
      const safeBrandId = input.brandProfileId.startsWith('local_') ? '' : input.brandProfileId;
      await updateCalendarEntry(entryId, {
        ...input,
        brandProfileId: safeBrandId,
      });
      await loadUserWorkspace(user.uid);
      return;
    }
    setCalendarEntries((prev) =>
      prev
        .map((e) => (e.id === entryId ? { ...e, ...input } : e))
        .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
    );
  };

  const handleUpdateCalendarStatus = async (entryId: string, status: CalendarStatus) => {
    if (user && !entryId.startsWith('local_cal_')) {
      await updateCalendarEntryStatus(entryId, status);
    }
    setCalendarEntries((prev) =>
      prev.map((e) => (e.id === entryId ? { ...e, status } : e))
    );
  };

  const handleDeleteCalendarEntry = async (entryId: string) => {
    if (user && !entryId.startsWith('local_cal_')) {
      await deleteCalendarEntry(entryId);
    }
    setCalendarEntries((prev) => prev.filter((e) => e.id !== entryId));
  };

  const activeBrandSources = selectedBrandId ? sourcesByBrand[selectedBrandId] || [] : [];
  const activeStyleSources = selectedStyleId ? sourcesByStyle[selectedStyleId] || [] : [];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F2] dark:bg-[#0B0A14] text-[#141416] dark:text-[#F4F3F8] studio-ambient-bg pb-24 md:pb-0 transition-colors duration-200">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        authLoading={!authReady}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
        brandCount={brands.length}
        styleCount={styleProfiles.length}
        calendarCount={calendarEntries.length}
        libraryCount={contents.length}
      />

      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
      />

      {authError && (
        <div className="max-w-[1380px] mx-auto w-full px-4 sm:px-8 pt-4">
          <div className="p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-500/30 rounded-xl text-xs text-red-900 dark:text-red-200 leading-relaxed">
            {authError}
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'home' && (
          <StudioHome
            userName={user?.displayName || user?.email?.split('@')[0]}
            brands={brands}
            selectedBrandId={selectedBrandId}
            contents={contents}
            calendarEntries={calendarEntries}
            onSelectBrand={setSelectedBrandId}
            onQuickPromptSubmit={(promptText) => {
              setQuickPromptRequest({ id: Date.now(), prompt: promptText });
              setActiveTab('studio');
            }}
            onOpenWrite={() => setActiveTab('studio')}
            onOpenRewrite={() => {
              if (contents.length > 0) {
                setLoadedContent(contents[0]);
              }
              setActiveTab('studio');
            }}
            onOpenBrands={() => setActiveTab('brands')}
            onOpenCalendar={() => setActiveTab('calendar')}
            onOpenLibrary={() => setActiveTab('library')}
            onLoadContent={(content) => {
              setLoadedContent(content);
              setActiveTab('studio');
            }}
            onWriteFromCalendar={(entry) => {
              setLoadedCalendarBrief(entry);
              setActiveTab('studio');
            }}
          />
        )}

        {activeTab === 'studio' && (
          <ContentStudio
            brands={brands}
            selectedBrandId={selectedBrandId}
            brandSources={activeBrandSources}
            styleProfiles={styleProfiles}
            selectedStyleId={selectedStyleId}
            styleSources={activeStyleSources}
            onSelectBrand={setSelectedBrandId}
            onSelectStyle={setSelectedStyleId}
            onGoToBrands={() => setActiveTab('brands')}
            onGoToStyle={() => setActiveTab('style')}
            onSaveContent={handleSaveContent}
            loadedContent={loadedContent}
            onClearLoadedContent={() => setLoadedContent(null)}
            loadedCalendarBrief={loadedCalendarBrief}
            onClearLoadedCalendarBrief={() => setLoadedCalendarBrief(null)}
            quickPromptRequest={quickPromptRequest}
            onClearQuickPromptRequest={() => setQuickPromptRequest(null)}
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

        {activeTab === 'style' && (
          <WritingStyleHub
            styleProfiles={styleProfiles}
            selectedStyleId={selectedStyleId}
            styleSources={activeStyleSources}
            isSignedIn={Boolean(user)}
            isSaving={isSavingStyle}
            onSelectStyle={setSelectedStyleId}
            onSaveStyle={handleSaveStyle}
            onDeleteStyle={handleDeleteStyle}
            onAddStyleSource={handleAddStyleSource}
            onUpdateStyleSource={handleUpdateStyleSource}
            onDeleteStyleSource={handleDeleteStyleSource}
            onWriteWithStyle={(styleId) => {
              setSelectedStyleId(styleId);
              setActiveTab('studio');
            }}
            onRequestSignIn={handleSignIn}
          />
        )}

        {activeTab === 'calendar' && (
          <ContentCalendar
            entries={calendarEntries}
            brands={brands}
            selectedBrandId={selectedBrandId}
            brandSources={activeBrandSources}
            contents={contents}
            isSignedIn={Boolean(user)}
            onSelectBrand={setSelectedBrandId}
            onCreateEntry={handleCreateCalendarEntry}
            onUpdateEntry={handleUpdateCalendarEntry}
            onUpdateStatus={handleUpdateCalendarStatus}
            onDeleteEntry={handleDeleteCalendarEntry}
            onWriteInStudio={(entry) => {
              setLoadedCalendarBrief(entry);
              setActiveTab('studio');
            }}
            onLoadSavedContent={(content) => {
              setLoadedContent(content);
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

      <footer className="border-t border-zinc-200/90 dark:border-white/[0.08] py-5 px-4 sm:px-8 mt-8">
        <div className="max-w-[1380px] mx-auto flex items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="font-medium text-zinc-700 dark:text-zinc-300">ကလောင်</span>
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
