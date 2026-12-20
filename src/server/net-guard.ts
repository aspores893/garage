import { isIP } from 'node:net';

/** Addresses a server-side download may reach: public unicast only (no loopback, private, link-local, CGNAT, multicast
 * or reserved ranges, IPv4 or IPv6, including IPv4-mapped IPv6). Guards the PDF cache against SSRF. */
export function publicAddress(address:string){
  const version=isIP(address);
  if(version===4){
    const [a,b]=address.split('.').map(Number);
    return !(a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&b===168||
      a===100&&b>=64&&b<=127||a===192&&b===0||a===198&&(b===18||b===19));
  }
  if(version===6){
    const lower=address.toLowerCase();
    const mapped=lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if(mapped)return publicAddress(mapped[1]);
    if(lower==='::'||lower==='::1')return false;
    const first=parseInt(lower.split(':')[0]||'0',16);
    return !((first&0xfe00)===0xfc00||(first&0xffc0)===0xfe80||(first&0xff00)===0xff00||lower.startsWith('64:ff9b:')||lower.startsWith('2001:db8:'));
  }
  return false;
}
