export function publicApiOrigin(env) {
  const current=env.VITE_API_URL;
  const legacy=env.REACT_APP_API_URL;
  const value=current || legacy || "https://college-management-system-s6xa.onrender.com";
  const url=new URL(value);
  const loopback=["localhost","127.0.0.1","[::1]"].includes(url.hostname);
  if ((url.protocol!=="https:" && !(url.protocol==="http:"&&loopback)) ||
      url.username || url.password || url.pathname!=="/" || url.search || url.hash) {
    throw new Error("API URL must be an exact HTTPS origin or HTTP loopback origin");
  }
  return url.origin;
}
