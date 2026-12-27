
export const BASE_PATH = '/nexor';
export function nexorPath(p) {
    return p === BASE_PATH || p.startsWith(BASE_PATH + '/')
        ? p
        : BASE_PATH + p;
}
