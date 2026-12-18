// Device preferences (theme, last car) in localStorage. Failures leave the preference for the current tab only.
export function readSetting(key:string){try{return typeof window==='undefined'?null:localStorage.getItem(key);}catch{return null;}}
export function remember(key:string,value:string){try{localStorage.setItem(key,value);}catch{/* Preferences apply to the current tab. */}}
