export const COURSE_LEVELS = ["Beginner", "Intermediate", "Advanced"];

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MAX_SLUG_LENGTH = 100;

export const MAX_LIST_ITEMS = 20;
export const MAX_SKILL_LENGTH = 40;
export const MAX_TEXT_ITEM_LENGTH = 200;
export const MAX_SECTIONS = 50;
export const MAX_LESSONS_PER_SECTION = 100;

export const MAX_PRICE = 1000000;

// Listing limits
export const DEFAULT_PAGE_SIZE = 9;
export const MAX_PAGE_SIZE = 50;
export const MAX_SEARCH_LENGTH = 100;
export const MAX_CATEGORY_LENGTH = 50;

// Escapes characters that have a special meaning in regular expressions, so that a search
// term is always matched literally and can never act as a pattern.
export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");