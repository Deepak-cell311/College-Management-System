// Browser guidance only; server independently validates the same byte boundary.
export function newPasswordValidation(value) {
    if (typeof value !== "string" || !value.trim() || [...value].length < 12)
        return "Use at least 12 characters for a new password.";
    if (new TextEncoder().encode(value).length > 72)
        return "Use no more than 72 UTF-8 bytes.";
    return true;
}
