/** Resolves the backend API base URL from the environment variable.
 *  - In production: set NEXT_PUBLIC_API_URL to your Railway/Render backend URL
 *  - In development: falls back to http://localhost:8080
 */
export const API_URL =
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8080";
