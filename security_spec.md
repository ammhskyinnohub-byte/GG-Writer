# Security Specification — Kalaung Studio

## 1. Data Invariants
1. **Owner Isolation (`/users/{userId}`)**: Only the authenticated, email-verified user whose `request.auth.uid == userId` may `get`, `create`, or `update` their own user profile. Blanket `list` is strictly denied to prevent PII enumeration.
2. **Brand Knowledge Ownership (`/brandProfiles/{profileId}`)**: Every `BrandProfile` must have `ownerId == request.auth.uid`, valid bounded string lengths matching `firebase-blueprint.json`, `defaultHashtags.size() <= 20`, and server-enforced `createdAt == request.time` (immutable on update). Only the owner may read, list (`resource.data.ownerId == request.auth.uid`), create, update, or delete their brand profiles.
3. **Generated Content Integrity (`/generatedContents/{contentId}`)**: Every `GeneratedContent` must have `ownerId == request.auth.uid`, `length` strictly in `['short', 'medium', 'long']`, `hashtags.size() <= 25`, `body` non-empty and `<= 15000` chars, and if `brandProfileId != ""`, the referenced `/brandProfiles/{brandProfileId}` must exist and belong to `request.auth.uid`.
4. **Brand Source Master Gate (`/brandProfiles/{profileId}/sources/{sourceId}`)**: Every `BrandSource` must reference an existing parent `/brandProfiles/{profileId}` owned by `request.auth.uid`, enforce `sourceType in ['pdf', 'image', 'google_doc', 'website']`, bound `fileSizeBytes <= 15728640`, bound `extractedContent <= 15000` chars, and never allow changing `brandProfileId` or `sourceType` on update.
5. **Content Calendar Integrity (`/calendarEntries/{entryId}`)**: Every `CalendarEntry` must have `ownerId == request.auth.uid`, `scheduledDate` matching `^\\d{4}-\\d{2}-\\d{2}$` (length 10), `status in ['idea', 'draft', 'ready', 'published']`, bounded string lengths matching `firebase-blueprint.json`, and if `brandProfileId != ""` or `linkedContentId != ""`, the referenced document must exist and belong to `request.auth.uid`. `ownerId` and `createdAt` remain immutable on update.
6. **Writing Style Profile Ownership (`/writingStyleProfiles/{profileId}`)**: Every `WritingStyleProfile` must have `ownerId == request.auth.uid`, non-empty `profileName <= 120`, bounded `authorBio <= 1000`, `toneAndCadence <= 1500`, `sampleTexts <= 3000`, and server-enforced `createdAt == request.time` (immutable on update).
7. **Writing Style Source Integrity (`/writingStyleSources/{sourceId}`)**: Every `WritingStyleSource` must have `ownerId == request.auth.uid`, reference an existing parent `/writingStyleProfiles/{styleProfileId}` owned by `request.auth.uid`, enforce `sourceType in ['pdf', 'image', 'google_doc', 'website', 'text']`, bound `fileSizeBytes <= 15728640`, bound `extractedContent <= 15000` chars, and never allow changing `styleProfileId` or `sourceType` on update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on BrandProfile Create**: `{ ownerId: "other_user_uid", brandName: "Test" }` -> `PERMISSION_DENIED`.
2. **Ghost Field Injection (Shadow Write)**: `{ ...validBrandProfile, isAdmin: true }` -> `PERMISSION_DENIED` (`hasOnly` rejects).
3. **Oversized ID Poisoning**: Document ID of length 200 or containing `/` or `$` -> `PERMISSION_DENIED` (`isValidId` rejects).
4. **Unverified Email Write**: Authenticated user with `email_verified: false` creating a `BrandProfile` -> `PERMISSION_DENIED`.
5. **PII Cross-User Read**: User A attempting `get(/users/userB)` -> `PERMISSION_DENIED`.
6. **PII Collection List Scraping**: Any user attempting `list(/users)` -> `PERMISSION_DENIED`.
7. **Blanket List Scraping on BrandProfiles**: Querying `/brandProfiles` without `where('ownerId', '==', auth.uid)` -> `PERMISSION_DENIED`.
8. **Timestamp Forgery**: Creating `BrandProfile` with `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
9. **Immutable Owner Mutation**: Updating `BrandProfile.ownerId` or `createdAt` -> `PERMISSION_DENIED`.
10. **Orphan / Cross-Owner Reference**: Creating `GeneratedContent` with `brandProfileId: "userBs_profile_id"` -> `PERMISSION_DENIED` (`get()` verifies ownership).
11. **Unbounded Array / Payload Exhaustion**: `BrandProfile` with 25 `defaultHashtags` or `body` > 15,000 characters -> `PERMISSION_DENIED`.
12. **Invalid Enum / Type Poisoning**: Updating `GeneratedContent.length` to `"mega"` or `isFavorite` to `"yes"` -> `PERMISSION_DENIED`.
