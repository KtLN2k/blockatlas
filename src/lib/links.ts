const LINK = /(?:https?|ftp):\/\/|\bwww\.|\b[\p{L}\p{N}-]+\s?(?:\.|\(dot\)|\[dot\])\s?(?:com|net|org|io|gg|me|co|ru|xyz|info|biz|shop|site|online|store|link|live|club|top|app|dev|tv|ly|to|cc|uk|de|fr|il|tk|ml)(?![\p{L}\p{N}])|\bdiscord(?:app)?\s?[./]|[\w.+-]+@[\w-]+\.\w{2,}/iu;
/** Finds web addresses and email addresses, also when they are written to slip through. */
export const hasLink = (text: string): boolean => LINK.test(text.normalize('NFKC'));
