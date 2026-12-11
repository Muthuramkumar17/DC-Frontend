/**
 * @file useDebounce.js
 * @description Compatibility wrapper for existing search consumers.
 *
 * Search requests are allowed to follow the current input immediately. The
 * previous timer added an intentional wait before every request.
 */
export const useDebounce = (value) => value;

export default useDebounce;
