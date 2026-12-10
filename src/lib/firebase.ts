import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  FIELD_LIMITS,
  type BrandProfile,
  type BrandProfileInput,
  type BrandSource,
  type BrandSourceInput,
  type CalendarEntry,
  type CalendarEntryInput,
  type CalendarStatus,
  type ContentLength,
  type GeneratedContent,
  type WritingStyleProfile,
  type WritingStyleProfileInput,
  type WritingStyleSource,
  type WritingStyleSourceInput,
} from '../types/studio';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

function clampString(val: unknown, max: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, max);
}

function sanitizeHashtags(tags: unknown, maxCount: number): string[] {
  if (!Array.isArray(tags)) return [];
  const unique = new Set<string>();
  for (const item of tags) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim().replace(/\s+/g, '');
    if (!cleaned) continue;
    const normalized = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
    unique.add(normalized.slice(0, FIELD_LIMITS.hashtagMaxLength));
    if (unique.size >= maxCount) break;
  }
  return Array.from(unique);
}

export function sanitizeBrandProfileInput(input: BrandProfileInput): BrandProfileInput {
  const brandName = clampString(input.brandName, FIELD_LIMITS.brandName);
  if (!brandName) {
    throw new Error('Brand / Page အမည်ကို ဖြည့်သွင်းပေးပါ။');
  }
  return {
    brandName,
    industry: clampString(input.industry, FIELD_LIMITS.industry),
    brandStory: clampString(input.brandStory, FIELD_LIMITS.brandStory),
    targetAudience: clampString(input.targetAudience, FIELD_LIMITS.targetAudience),
    productsAndUsp: clampString(input.productsAndUsp, FIELD_LIMITS.productsAndUsp),
    pricingAndOffers: clampString(input.pricingAndOffers, FIELD_LIMITS.pricingAndOffers),
    contactAndCta: clampString(input.contactAndCta, FIELD_LIMITS.contactAndCta),
    voiceGuidelines: clampString(input.voiceGuidelines, FIELD_LIMITS.voiceGuidelines),
    defaultHashtags: sanitizeHashtags(input.defaultHashtags, FIELD_LIMITS.maxBrandHashtags),
  };
}

export async function syncUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const displayName = clampString(user.displayName || user.email?.split('@')[0] || 'Writer', 120);
    const email = clampString(user.email || '', 254);

    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        email,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export async function fetchBrandProfiles(uid: string): Promise<BrandProfile[]> {
  const path = 'brandProfiles';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<BrandProfile, 'id'>),
      }))
      .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createBrandProfile(
  uid: string,
  input: BrandProfileInput
): Promise<BrandProfile> {
  const path = 'brandProfiles';
  const sanitized = sanitizeBrandProfileInput(input);
  try {
    const docRef = await addDoc(collection(db, path), {
      ownerId: uid,
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const createdSnap = await getDoc(docRef);
    return {
      id: docRef.id,
      ...(createdSnap.data() as Omit<BrandProfile, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBrandProfile(
  profileId: string,
  input: BrandProfileInput
): Promise<void> {
  const path = `brandProfiles/${profileId}`;
  const sanitized = sanitizeBrandProfileInput(input);
  try {
    await updateDoc(doc(db, 'brandProfiles', profileId), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBrandProfile(uid: string, profileId: string): Promise<void> {
  const path = `brandProfiles/${profileId}`;
  try {
    const childSources = await fetchBrandSources(uid, profileId);
    for (const src of childSources) {
      await deleteDoc(doc(db, 'brandProfiles', profileId, 'sources', src.id));
    }
    await deleteDoc(doc(db, 'brandProfiles', profileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchBrandSources(uid: string, profileId: string): Promise<BrandSource[]> {
  const path = `brandProfiles/${profileId}/sources`;
  try {
    const q = query(
      collection(db, 'brandProfiles', profileId, 'sources'),
      where('ownerId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<BrandSource, 'id'>),
      }))
      .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createBrandSource(
  uid: string,
  profileId: string,
  input: BrandSourceInput
): Promise<BrandSource> {
  const path = `brandProfiles/${profileId}/sources`;
  const title = clampString(input.title, FIELD_LIMITS.sourceTitle) || 'Brand Source';
  const extractedContent = clampString(input.extractedContent, FIELD_LIMITS.extractedContent);
  if (!extractedContent) {
    throw new Error('Source မှ ထုတ်ယူထားသော အချက်အလက် ဗလာဖြစ်နေပါသည်။');
  }
  const safeSize = Math.max(
    0,
    Math.min(FIELD_LIMITS.maxFileSizeBytes, Math.trunc(Number(input.fileSizeBytes) || 0))
  );

  try {
    const docRef = await addDoc(collection(db, 'brandProfiles', profileId, 'sources'), {
      ownerId: uid,
      brandProfileId: profileId,
      sourceType: input.sourceType,
      title,
      sourceUrl: clampString(input.sourceUrl, FIELD_LIMITS.sourceUrl),
      fileName: clampString(input.fileName, FIELD_LIMITS.fileName),
      mimeType: clampString(input.mimeType, FIELD_LIMITS.mimeType),
      fileSizeBytes: safeSize,
      summary: clampString(input.summary, FIELD_LIMITS.sourceSummary),
      extractedContent,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const createdSnap = await getDoc(docRef);
    return {
      id: docRef.id,
      ...(createdSnap.data() as Omit<BrandSource, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBrandSource(
  profileId: string,
  sourceId: string,
  updates: { title: string; summary: string; extractedContent: string }
): Promise<void> {
  const path = `brandProfiles/${profileId}/sources/${sourceId}`;
  const title = clampString(updates.title, FIELD_LIMITS.sourceTitle) || 'Brand Source';
  const extractedContent = clampString(updates.extractedContent, FIELD_LIMITS.extractedContent);
  if (!extractedContent) {
    throw new Error('Source အချက်အလက် ဗလာဖြစ်၍ မရပါ။');
  }
  try {
    await updateDoc(doc(db, 'brandProfiles', profileId, 'sources', sourceId), {
      title,
      summary: clampString(updates.summary, FIELD_LIMITS.sourceSummary),
      extractedContent,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBrandSource(profileId: string, sourceId: string): Promise<void> {
  const path = `brandProfiles/${profileId}/sources/${sourceId}`;
  try {
    await deleteDoc(doc(db, 'brandProfiles', profileId, 'sources', sourceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchGeneratedContents(uid: string): Promise<GeneratedContent[]> {
  const path = 'generatedContents';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<GeneratedContent, 'id'>),
      }))
      .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SaveGeneratedContentInput {
  brandProfileId: string;
  brandNameSnapshot: string;
  title: string;
  topic: string;
  platform: string;
  writingStyle: string;
  tone: string;
  length: ContentLength;
  hashtags: string[];
  hook: string;
  body: string;
  cta: string;
}

export async function saveGeneratedContent(
  uid: string,
  input: SaveGeneratedContentInput
): Promise<GeneratedContent> {
  const path = 'generatedContents';
  const body = clampString(input.body, FIELD_LIMITS.body);
  if (!body) {
    throw new Error('သိမ်းဆည်းရန် Content စာသား ဗလာဖြစ်နေပါသည်။');
  }
  const title = clampString(input.title || input.topic || 'Myanmar Content', FIELD_LIMITS.title);
  const length: ContentLength =
    input.length === 'short' || input.length === 'long' ? input.length : 'medium';

  try {
    const docRef = await addDoc(collection(db, path), {
      ownerId: uid,
      brandProfileId: clampString(input.brandProfileId, 128),
      brandNameSnapshot: clampString(input.brandNameSnapshot, FIELD_LIMITS.brandName),
      title,
      topic: clampString(input.topic, FIELD_LIMITS.topic),
      platform: clampString(input.platform, FIELD_LIMITS.platform),
      writingStyle: clampString(input.writingStyle, FIELD_LIMITS.writingStyle),
      tone: clampString(input.tone, FIELD_LIMITS.tone),
      length,
      hashtags: sanitizeHashtags(input.hashtags, FIELD_LIMITS.maxContentHashtags),
      hook: clampString(input.hook, FIELD_LIMITS.hook),
      body,
      cta: clampString(input.cta, FIELD_LIMITS.cta),
      isFavorite: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const createdSnap = await getDoc(docRef);
    return {
      id: docRef.id,
      ...(createdSnap.data() as Omit<GeneratedContent, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateGeneratedContentText(
  contentId: string,
  updates: {
    title: string;
    hook: string;
    body: string;
    cta: string;
    hashtags: string[];
  }
): Promise<void> {
  const path = `generatedContents/${contentId}`;
  try {
    await updateDoc(doc(db, 'generatedContents', contentId), {
      title: clampString(updates.title, FIELD_LIMITS.title) || 'Myanmar Content',
      hook: clampString(updates.hook, FIELD_LIMITS.hook),
      body: clampString(updates.body, FIELD_LIMITS.body),
      cta: clampString(updates.cta, FIELD_LIMITS.cta),
      hashtags: sanitizeHashtags(updates.hashtags, FIELD_LIMITS.maxContentHashtags),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleContentFavorite(
  contentId: string,
  isFavorite: boolean
): Promise<void> {
  const path = `generatedContents/${contentId}`;
  try {
    await updateDoc(doc(db, 'generatedContents', contentId), {
      isFavorite,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGeneratedContent(contentId: string): Promise<void> {
  const path = `generatedContents/${contentId}`;
  try {
    await deleteDoc(doc(db, 'generatedContents', contentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function normalizeCalendarDate(val: unknown): string {
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
    return val.trim();
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeCalendarStatus(val: unknown): CalendarStatus {
  if (val === 'draft' || val === 'ready' || val === 'published') return val;
  return 'idea';
}

export async function fetchCalendarEntries(uid: string): Promise<CalendarEntry[]> {
  const path = 'calendarEntries';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(120)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CalendarEntry, 'id'>),
      }))
      .sort((a, b) => {
        const cmp = (a.scheduledDate || '').localeCompare(b.scheduledDate || '');
        if (cmp !== 0) return cmp;
        return toMillis(a.createdAt) - toMillis(b.createdAt);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCalendarEntry(
  uid: string,
  input: CalendarEntryInput
): Promise<CalendarEntry> {
  const path = 'calendarEntries';
  const title = clampString(input.title || input.topic, FIELD_LIMITS.title);
  if (!title) {
    throw new Error('Calendar ခေါင်းစဉ် ထည့်ပေးပါ။');
  }
  const scheduledDate = normalizeCalendarDate(input.scheduledDate);

  try {
    const docRef = await addDoc(collection(db, path), {
      ownerId: uid,
      brandProfileId: clampString(input.brandProfileId, 128),
      brandNameSnapshot: clampString(input.brandNameSnapshot, FIELD_LIMITS.brandName),
      scheduledDate,
      title,
      topic: clampString(input.topic, FIELD_LIMITS.topic),
      platform: clampString(input.platform || 'Facebook Post', FIELD_LIMITS.platform),
      writingStyle: clampString(input.writingStyle || 'Storytelling', FIELD_LIMITS.writingStyle),
      status: normalizeCalendarStatus(input.status),
      notes: clampString(input.notes, FIELD_LIMITS.calendarNotes),
      linkedContentId: clampString(input.linkedContentId, 128),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const createdSnap = await getDoc(docRef);
    return {
      id: docRef.id,
      ...(createdSnap.data() as Omit<CalendarEntry, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCalendarEntry(
  entryId: string,
  input: CalendarEntryInput
): Promise<void> {
  const path = `calendarEntries/${entryId}`;
  const title = clampString(input.title || input.topic, FIELD_LIMITS.title);
  if (!title) {
    throw new Error('Calendar ခေါင်းစဉ် ထည့်ပေးပါ။');
  }

  try {
    await updateDoc(doc(db, 'calendarEntries', entryId), {
      brandProfileId: clampString(input.brandProfileId, 128),
      brandNameSnapshot: clampString(input.brandNameSnapshot, FIELD_LIMITS.brandName),
      scheduledDate: normalizeCalendarDate(input.scheduledDate),
      title,
      topic: clampString(input.topic, FIELD_LIMITS.topic),
      platform: clampString(input.platform || 'Facebook Post', FIELD_LIMITS.platform),
      writingStyle: clampString(input.writingStyle || 'Storytelling', FIELD_LIMITS.writingStyle),
      status: normalizeCalendarStatus(input.status),
      notes: clampString(input.notes, FIELD_LIMITS.calendarNotes),
      linkedContentId: clampString(input.linkedContentId, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCalendarEntryStatus(
  entryId: string,
  status: CalendarStatus
): Promise<void> {
  const path = `calendarEntries/${entryId}`;
  try {
    await updateDoc(doc(db, 'calendarEntries', entryId), {
      status: normalizeCalendarStatus(status),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCalendarEntry(entryId: string): Promise<void> {
  const path = `calendarEntries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'calendarEntries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function sanitizeWritingStyleProfileInput(input: WritingStyleProfileInput): WritingStyleProfileInput {
  const profileName = clampString(input.profileName, 120);
  if (!profileName) {
    throw new Error('Writing Style Profile အမည်ကို ဖြည့်သွင်းပေးပါ။');
  }
  return {
    profileName,
    authorBio: clampString(input.authorBio, 1000),
    toneAndCadence: clampString(input.toneAndCadence, 1500),
    sampleTexts: clampString(input.sampleTexts, FIELD_LIMITS.brandStory),
  };
}

export async function fetchWritingStyleProfiles(uid: string): Promise<WritingStyleProfile[]> {
  const path = 'writingStyleProfiles';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ownerId: d.data().ownerId || '',
        profileName: d.data().profileName || '',
        authorBio: d.data().authorBio || '',
        toneAndCadence: d.data().toneAndCadence || '',
        sampleTexts: d.data().sampleTexts || '',
        createdAt: d.data().createdAt,
        updatedAt: d.data().updatedAt,
      }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createWritingStyleProfile(uid: string, input: WritingStyleProfileInput): Promise<WritingStyleProfile> {
  const path = 'writingStyleProfiles';
  const clean = sanitizeWritingStyleProfileInput(input);
  try {
    const docRef = await addDoc(collection(db, path), {
      ownerId: uid,
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: docRef.id,
      ownerId: uid,
      ...clean,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWritingStyleProfile(profileId: string, input: WritingStyleProfileInput): Promise<void> {
  const path = `writingStyleProfiles/${profileId}`;
  const clean = sanitizeWritingStyleProfileInput(input);
  try {
    await updateDoc(doc(db, 'writingStyleProfiles', profileId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWritingStyleProfile(uid: string, profileId: string): Promise<void> {
  const path = `writingStyleProfiles/${profileId}`;
  try {
    const sourcesSnap = await getDocs(
      query(collection(db, 'writingStyleSources'), where('styleProfileId', '==', profileId), where('ownerId', '==', uid))
    );
    for (const srcDoc of sourcesSnap.docs) {
      await deleteDoc(doc(db, 'writingStyleSources', srcDoc.id));
    }
    await deleteDoc(doc(db, 'writingStyleProfiles', profileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchWritingStyleSources(uid: string, styleProfileId: string): Promise<WritingStyleSource[]> {
  const path = 'writingStyleSources';
  try {
    const q = query(
      collection(db, path),
      where('styleProfileId', '==', styleProfileId),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ownerId: d.data().ownerId || '',
        styleProfileId: d.data().styleProfileId || '',
        sourceType: d.data().sourceType || 'pdf',
        title: d.data().title || '',
        sourceUrl: d.data().sourceUrl || '',
        fileName: d.data().fileName || '',
        mimeType: d.data().mimeType || '',
        fileSizeBytes: d.data().fileSizeBytes || 0,
        summary: d.data().summary || '',
        extractedContent: d.data().extractedContent || '',
        createdAt: d.data().createdAt,
        updatedAt: d.data().updatedAt,
      }))
      .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createWritingStyleSource(
  uid: string,
  styleProfileId: string,
  input: WritingStyleSourceInput
): Promise<WritingStyleSource> {
  const path = 'writingStyleSources';
  const title = clampString(input.title, FIELD_LIMITS.sourceTitle) || 'Writing Sample';
  const extractedContent = clampString(input.extractedContent, FIELD_LIMITS.extractedContent);
  if (!extractedContent) {
    throw new Error('Writing Sample စာသား ဗလာဖြစ်နေပါသည်။');
  }
  const safeSize = Math.max(
    0,
    Math.min(FIELD_LIMITS.maxFileSizeBytes, Math.trunc(Number(input.fileSizeBytes) || 0))
  );

  try {
    const docRef = await addDoc(collection(db, path), {
      ownerId: uid,
      styleProfileId,
      sourceType: input.sourceType,
      title,
      sourceUrl: clampString(input.sourceUrl, FIELD_LIMITS.sourceUrl),
      fileName: clampString(input.fileName, FIELD_LIMITS.fileName),
      mimeType: clampString(input.mimeType, FIELD_LIMITS.mimeType),
      fileSizeBytes: safeSize,
      summary: clampString(input.summary, FIELD_LIMITS.sourceSummary),
      extractedContent,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const createdSnap = await getDoc(docRef);
    return {
      id: docRef.id,
      ...(createdSnap.data() as Omit<WritingStyleSource, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWritingStyleSource(
  _styleProfileId: string,
  sourceId: string,
  updates: { title: string; summary: string; extractedContent: string }
): Promise<void> {
  const path = `writingStyleSources/${sourceId}`;
  const title = clampString(updates.title, FIELD_LIMITS.sourceTitle) || 'Writing Sample';
  const extractedContent = clampString(updates.extractedContent, FIELD_LIMITS.extractedContent);
  if (!extractedContent) {
    throw new Error('Writing Sample စာသား ဗလာဖြစ်၍ မရပါ။');
  }
  try {
    await updateDoc(doc(db, 'writingStyleSources', sourceId), {
      title,
      summary: clampString(updates.summary, FIELD_LIMITS.sourceSummary),
      extractedContent,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWritingStyleSource(_styleProfileId: string, sourceId: string): Promise<void> {
  const path = `writingStyleSources/${sourceId}`;
  try {
    await deleteDoc(doc(db, 'writingStyleSources', sourceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
