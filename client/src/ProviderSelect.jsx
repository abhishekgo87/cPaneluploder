import { useNavigate } from 'react-router-dom';

function ProviderSelect() {
  const navigate = useNavigate();

  const providers = [
    {
      key: 'hostinger',
      name: 'Hostinger',
      tagline: 'SFTP Secure Connection',
      icon: (
        <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
        </svg>
      ),
      color: '#6c5ce7',
      gradient: 'from-[#6c5ce7] to-[#a29bfe]',
      glow: 'rgba(108, 92, 231, 0.4)',
    },
    {
      key: 'godaddy',
      name: 'GoDaddy',
      tagline: 'SFTP Secure Connection',
      icon: (
        <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5a17.92 17.92 0 01-8.716-2.247m0 0A8.966 8.966 0 013 12c0-1.264.26-2.466.727-3.559" />
        </svg>
      ),
      color: '#00d2ff',
      gradient: 'from-[#00d2ff] to-[#3a7bd5]',
      glow: 'rgba(0, 210, 255, 0.4)',
    },
  ];

  return (
    <div className="w-full relative min-h-screen flex flex-col font-sans text-text-main selection:bg-neon-accent/30 overflow-x-hidden">
      {/* Animated Background */}
      <div className="fixed top-1/2 left-1/2 w-[200vw] h-[200vh] -translate-x-1/2 -translate-y-1/2 pointer-events-none -z-20 animate-rotateBg"
        style={{ background: 'radial-gradient(circle at center, rgba(30, 0, 70, 0.2) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(0, 240, 255, 0.1) 0%, transparent 40%)' }}></div>
      <div className="fixed top-[20%] right-[10%] w-[50vw] h-[50vw] pointer-events-none -z-10 animate-pulseBg"
        style={{ background: 'radial-gradient(circle, rgba(100, 50, 255, 0.1) 0%, transparent 70%)' }}></div>

      <div className="flex flex-col items-center justify-center flex-1 gap-12 p-6 md:p-10 z-10">
        {/* Header */}
        <header className="text-center animate-fadeInDown">
          <h1 className="text-[2.4rem] md:text-[3.2rem] font-bold tracking-tight text-white mb-3">
            Cloud<span className="text-neon-accent drop-shadow-[0_0_10px_rgba(0,240,255,0.5)]">Panel</span>
          </h1>
          <p className="text-text-muted text-sm md:text-base font-semibold tracking-[0.15em] uppercase">
            Select Your Hosting Provider
          </p>
        </header>

        {/* Provider Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 md:gap-8 max-w-[680px] w-full animate-slideUpFade">
          {providers.map((p) => (
            <button
              key={p.key}
              onClick={() => navigate(`/${p.key}`)}
              className="group relative bg-panel-bg backdrop-blur-xl border border-border rounded-2xl p-8 flex flex-col items-center gap-5 cursor-pointer transition-all duration-300 hover:-translate-y-2 hover:border-white/20 overflow-hidden"
              style={{
                boxShadow: `0 0 0 0 ${p.glow}`,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = `0 20px 60px ${p.glow}, 0 0 30px ${p.glow}`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = `0 0 0 0 ${p.glow}`;
              }}
            >
              {/* Glow dot */}
              <div
                className="absolute -top-20 left-1/2 -translate-x-1/2 w-40 h-40 rounded-full opacity-0 group-hover:opacity-30 transition-opacity duration-500 blur-3xl"
                style={{ background: p.color }}
              ></div>

              {/* Icon */}
              <div
                className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${p.gradient} flex items-center justify-center text-white group-hover:scale-110 transition-transform duration-300 shadow-lg`}
                style={{ boxShadow: `0 8px 24px ${p.glow}` }}
              >
                {p.icon}
              </div>

              {/* Info */}
              <div className="text-center">
                <h2 className="text-xl font-bold text-white mb-1 group-hover:text-white transition-colors">{p.name}</h2>
                <p className="text-text-muted text-xs font-semibold tracking-wider uppercase">{p.tagline}</p>
              </div>

              {/* Arrow indicator */}
              <div className="mt-2 w-10 h-10 rounded-full border border-white/10 flex items-center justify-center group-hover:border-white/30 group-hover:bg-white/5 transition-all">
                <svg className="w-4 h-4 text-text-muted group-hover:text-white group-hover:translate-x-0.5 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                </svg>
              </div>

              {/* Shimmer effect */}
              <div className="absolute top-0 -left-full w-1/2 h-full bg-gradient-to-r from-transparent via-white/5 to-transparent -skew-x-12 group-hover:left-[200%] transition-all duration-700"></div>
            </button>
          ))}
        </div>


      </div>
    </div>
  );
}

export default ProviderSelect;
