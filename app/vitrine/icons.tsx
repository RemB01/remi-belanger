type IconName='arrow'|'mic'|'micOff'|'audio'|'mute'|'power'|'send'|'menu'|'close';
export function Icon({name}:{name:IconName}) {
  const icons:Record<IconName,React.ReactNode>={
    arrow:<path d="M4 12h15m-6-6 6 6-6 6"/>,
    mic:<><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v3m-3 0h6"/></>,
    micOff:<path d="M3 3l18 18M9 9v3a3 3 0 0 0 5 2M9 5a3 3 0 0 1 6 1v5m4 0a7 7 0 0 1-2 5M5 11a7 7 0 0 0 7 7v3m-3 0h6"/>,
    audio:<path d="M4 9v6h4l5 4V5L8 9H4Zm12 0a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/>,
    mute:<path d="M4 9v6h4l5 4V5L8 9H4Zm12 1 4 4m0-4-4 4"/>,
    power:<path d="M12 2v9m4-6a8 8 0 1 1-8 0"/>,
    send:<path d="m3 11 18-8-6 18-4-7-8-3Zm8 3L21 3"/>,
    menu:<path d="M4 6h16M4 12h16M4 18h16"/>,
    close:<path d="m6 6 12 12m0-12L6 18"/>,
  };
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}
