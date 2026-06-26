/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as analytics from "../analytics.js";
import type * as announcements from "../announcements.js";
import type * as attendance from "../attendance.js";
import type * as auth from "../auth.js";
import type * as committees from "../committees.js";
import type * as conferenceSessions from "../conferenceSessions.js";
import type * as crisis from "../crisis.js";
import type * as crons from "../crons.js";
import type * as delegates from "../delegates.js";
import type * as migrateFromExcel from "../migrateFromExcel.js";
import type * as motions from "../motions.js";
import type * as notes from "../notes.js";
import type * as oc from "../oc.js";
import type * as scores from "../scores.js";
import type * as seed from "../seed.js";
import type * as seedOC from "../seedOC.js";
import type * as speeches from "../speeches.js";
import type * as timers from "../timers.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  analytics: typeof analytics;
  announcements: typeof announcements;
  attendance: typeof attendance;
  auth: typeof auth;
  committees: typeof committees;
  conferenceSessions: typeof conferenceSessions;
  crisis: typeof crisis;
  crons: typeof crons;
  delegates: typeof delegates;
  migrateFromExcel: typeof migrateFromExcel;
  motions: typeof motions;
  notes: typeof notes;
  oc: typeof oc;
  scores: typeof scores;
  seed: typeof seed;
  seedOC: typeof seedOC;
  speeches: typeof speeches;
  timers: typeof timers;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
