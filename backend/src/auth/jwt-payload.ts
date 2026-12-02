/** Claims stored in the access token. Kept minimal: no personal data beyond the id and email. */
export interface JwtPayload {
  sub: string;
  email: string;
}
