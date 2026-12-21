// React's ids carry characters that a url(#…) reference does not parse
export const svgIdSuffix = (reactId: string): string => reactId.replace(/[^\w-]/g, '');
