export type Suggestion = Record<string, any>;

export type Person = { memberId: string; isProfileRow: boolean };

const MEMBER_ID = /^[UW][A-Z0-9]+$/;

/** The member a switcher result stands for: a person, their "View profile" row, or a DM with them. */
export function personOf(suggestion: Suggestion | null | undefined): Person | null {
  if (!suggestion || typeof suggestion !== 'object' || suggestion.is_type_slackbot) return null;
  let memberId: unknown;
  let isProfileRow = false;
  if (suggestion.is_type_user_profile) {
    memberId = suggestion.member?.id ?? String(suggestion.id ?? '').replace(/-profile$/, '');
    isProfileRow = true;
  } else if (suggestion.is_type_user) {
    memberId = suggestion.member?.id ?? suggestion.id;
  } else if (suggestion.is_type_channel && suggestion.channel?.is_im) {
    memberId = suggestion.channel.user;
  }
  if (typeof memberId !== 'string' || !MEMBER_ID.test(memberId) || memberId === 'USLACKBOT') return null;
  return { memberId, isProfileRow };
}

/** Slack's own "View profile" result, which opens the profile in the sidebar. */
export function asProfileRow(suggestion: Suggestion, memberId: string): Suggestion {
  return {
    ...suggestion,
    id: `${memberId}-profile`,
    is_type_user_profile: true,
    is_type_user: false,
    is_type_channel: false,
    isNavigational: false,
    is_type_navigational: false,
  };
}

/** A plain person result, which opens the DM. */
export function asPersonRow(suggestion: Suggestion, memberId: string): Suggestion {
  return {
    ...suggestion,
    id: memberId,
    key: memberId,
    is_type_user: true,
    is_type_user_profile: false,
    isNavigational: true,
    is_type_navigational: true,
  };
}

/** Replaces one entry of the accepted suggestions, leaving Slack's array alone. */
export function withSuggestion(suggestions: Suggestion[], index: number, suggestion: Suggestion): Suggestion[] {
  const next = suggestions.slice();
  next[index] = suggestion;
  return next;
}
