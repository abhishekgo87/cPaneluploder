import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

function HostingerPanel() {
  const navigate = useNavigate();
  // Connection credentials
  const [credentials, setCredentials] = useState({
    host: '', username: '', port: '22', password: '', domain: ''
  });

  // App state
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // File manager state
  const [currentPath, setCurrentPath] = useState('/home/u608833076/domains/theclubfarm.in/public_html/uploads');
  const [folders, setFolders] = useState([]);
  const [filesList, setFilesList] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Upload state
  const [files, setFiles] = useState(null);
  const fileInputRef = useRef(null);

  // Create folder state
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  // Sidebar folders (root level)
  const [sidebarFolders, setSidebarFolders] = useState([]);

  // --- Helpers ---
  const creds = () => ({
    host: credentials.host,
    port: credentials.port,
    username: credentials.username,
    password: credentials.password,
  });

  const buildUrl = (fileName) => {
    const domain = credentials.domain.trim();
    if (!domain) return null;
    const relativePath = currentPath.replace(/^\/home\/u608833076\/domains\/theclubfarm\.in\/public_html\/?/, '');
    const urlPath = relativePath ? `${relativePath}/${fileName}` : fileName;
    return `https://${domain}/${urlPath}`;
  };

  const showError = (msg) => setErrorMessage(msg);
  const clearError = () => setErrorMessage('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setCredentials(prev => ({ ...prev, [name]: value }));
  };

  // --- API Calls ---
  const handleConnect = async () => {
    const { host, username, password, port } = credentials;
    if (!host || !username || !password) {
      alert('Please fill in Host, Username, and Password.');
      return;
    }
    setIsLoading(true);
    clearError();
    try {
      const res = await fetch('/api/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(creds()),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Connection failed');
      setIsConnected(true);
      await loadFolder('/home/u608833076/domains/theclubfarm.in/public_html/uploads');
    } catch (err) {
      showError(`Connection Failed: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const loadFolder = async (path) => {
    setIsLoading(true);
    clearError();
    try {
      const res = await fetch('/api/list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...creds(), path }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to list directory');
      setCurrentPath(data.currentPath);
      setFolders(data.folders);
      setFilesList(data.files);
      setSearchQuery('');
      if (path === '/home/u608833076/domains/theclubfarm.in/public_html/uploads') {
        setSidebarFolders(data.folders);
      }
    } catch (err) {
      showError(`List Error: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshCurrent = () => loadFolder(currentPath);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!files || files.length === 0) { alert('Please select files to upload.'); return; }
    setIsLoading(true);
    clearError();
    const formData = new FormData();
    formData.append('host', credentials.host);
    formData.append('port', credentials.port);
    formData.append('username', credentials.username);
    formData.append('password', credentials.password);
    formData.append('currentPath', currentPath);
    formData.append('domain', credentials.domain);
    for (let i = 0; i < files.length; i++) formData.append('files', files[i]);
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setFiles(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await refreshCurrent();
    } catch (err) {
      showError(`Upload Error: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    setIsLoading(true);
    clearError();
    try {
      const res = await fetch('/api/create-folder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...creds(), currentPath, folderName: newFolderName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Create folder failed');
      setNewFolderName('');
      setShowCreateFolder(false);
      await refreshCurrent();
      if (currentPath === '/home/u608833076/domains/theclubfarm.in/public_html/uploads') {
        const rootRes = await fetch('/api/list', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...creds(), path: '/home/u608833076/domains/theclubfarm.in/public_html/uploads' }) });
        const rootData = await rootRes.json();
        if (rootRes.ok) setSidebarFolders(rootData.folders);
      }
    } catch (err) {
      showError(`Create Folder Error: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteFile = async (fileName) => {
    if (!window.confirm(`Permanently delete "${fileName}"?`)) return;
    setIsLoading(true);
    clearError();
    try {
      const res = await fetch('/api/delete-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...creds(), currentPath, fileName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      await refreshCurrent();
    } catch (err) {
      showError(`Delete Error: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteFolder = async (folderPath) => {
    const name = folderPath.split('/').pop();
    if (!window.confirm(`Delete folder "${name}" and ALL its contents? This cannot be undone.`)) return;
    setIsLoading(true);
    clearError();
    try {
      const res = await fetch('/api/delete-folder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...creds(), currentPath: folderPath }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete folder failed');
      if (currentPath === folderPath) {
        const parent = folderPath.split('/').slice(0, -1).join('/') || '/home/u608833076/domains/theclubfarm.in/public_html/uploads';
        await loadFolder(parent);
      } else {
        await refreshCurrent();
      }
      // Refresh sidebar
      const rootRes = await fetch('/api/list', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...creds(), path: '/home/u608833076/domains/theclubfarm.in/public_html/uploads' }) });
      const rootData = await rootRes.json();
      if (rootRes.ok) setSidebarFolders(rootData.folders);
    } catch (err) {
      showError(`Delete Folder Error: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    setIsConnected(false);
    setCurrentPath('/home/u608833076/domains/theclubfarm.in/public_html/uploads');
    setFolders([]);
    setFilesList([]);
    setSidebarFolders([]);
    setSearchQuery('');
    setErrorMessage('');
    setFiles(null);
    setShowCreateFolder(false);
    setNewFolderName('');
  };

  const navigateToFolder = (folderName) => loadFolder(`${currentPath}/${folderName}`);

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      // brief visual feedback could be added
    });
  };

  const breadcrumbs = currentPath.split('/');

  const filteredFolders = folders.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredFiles = filesList.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  // ============================================================
  // LOGIN SCREEN  (preserves existing premium dark theme)
  // ============================================================
  if (!isConnected) {
    return (
      <div className="w-full relative min-h-screen flex flex-col font-sans text-text-main selection:bg-neon-accent/30 overflow-x-hidden p-6 md:p-10">
        {/* Animated Background */}
        <div className="fixed top-1/2 left-1/2 w-[200vw] h-[200vh] -translate-x-1/2 -translate-y-1/2 pointer-events-none -z-20 animate-rotateBg"
          style={{ background: 'radial-gradient(circle at center, rgba(30, 0, 70, 0.2) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(0, 240, 255, 0.1) 0%, transparent 40%)' }}></div>
        <div className="fixed top-[20%] right-[10%] w-[50vw] h-[50vw] pointer-events-none -z-10 animate-pulseBg"
          style={{ background: 'radial-gradient(circle, rgba(100, 50, 255, 0.1) 0%, transparent 70%)' }}></div>

        {/* Back Button */}
        <button onClick={() => navigate('/')}
          className="fixed top-6 left-6 z-50 flex items-center gap-2 py-2 px-4 rounded-lg bg-white/5 border border-border text-text-muted text-sm font-medium hover:text-white hover:bg-white/10 transition-all cursor-pointer">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        <div className="w-full max-w-[560px] mx-auto flex flex-col gap-8 flex-1 z-10 justify-center">
          {/* Header */}
          <header className="text-center animate-fadeInDown shrink-0">
            <h1 className="text-[2.2rem] md:text-[2.8rem] font-bold tracking-tight text-white mb-2">
              Hostinger<span className="text-neon-accent drop-shadow-[0_0_10px_rgba(0,240,255,0.5)]">SFTP</span>
            </h1>
            <p className="text-text-muted text-xs md:text-sm font-semibold tracking-[0.2em] uppercase">Secure File Manager</p>
          </header>

          {/* Connection Form */}
          <section className="bg-panel-bg backdrop-blur-xl border border-border shadow-[0_20px_50px_rgba(0,0,0,0.3)] rounded-[20px] p-8 flex flex-col gap-6 animate-slideUpFade">
            <h2 className="text-sm font-bold uppercase tracking-widest text-text-muted flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-neon-accent shadow-[0_0_8px_var(--neon-accent)]"></span>
              SSH / SFTP Connection
            </h2>

            {/* Host */}
            <div className="relative">
              <input type="text" id="host" name="host" required placeholder=" "
                className="peer w-full pt-6 pb-2 px-4 bg-input-bg border border-border rounded-lg text-white text-[0.95rem] transition-all focus:outline-none focus:border-white/30 focus:bg-white/5"
                autoComplete="new-password" value={credentials.host} onChange={handleInputChange} />
              <label htmlFor="host" className="peer-label absolute left-4 top-1/2 -translate-y-1/2 text-text-muted text-[0.9rem] pointer-events-none transition-all">Hostname / IP</label>
              <span className="focus-border absolute bottom-0 left-1/2 w-0 h-0.5 bg-neon-accent transition-all -translate-x-1/2 peer-focus:w-[calc(100%-20px)]"></span>
            </div>

            {/* Username + Port */}
            <div className="flex gap-4">
              <div className="relative flex-1">
                <input type="text" id="username" name="username" required placeholder=" "
                  className="peer w-full pt-6 pb-2 px-4 bg-input-bg border border-border rounded-lg text-white text-[0.95rem] transition-all focus:outline-none focus:border-white/30 focus:bg-white/5"
                  autoComplete="new-password" value={credentials.username} onChange={handleInputChange} />
                <label htmlFor="username" className="peer-label absolute left-4 top-1/2 -translate-y-1/2 text-text-muted text-[0.9rem] pointer-events-none transition-all">Username</label>
                <span className="focus-border absolute bottom-0 left-1/2 w-0 h-0.5 bg-neon-accent transition-all -translate-x-1/2 peer-focus:w-[calc(100%-20px)]"></span>
              </div>
              <div className="relative w-28">
                <input type="number" id="port" name="port" required placeholder=" "
                  className="peer w-full pt-6 pb-2 px-4 bg-input-bg border border-border rounded-lg text-white text-[0.95rem] transition-all focus:outline-none focus:border-white/30 focus:bg-white/5"
                  value={credentials.port} onChange={handleInputChange} />
                <label htmlFor="port" className="peer-label absolute left-4 top-1/2 -translate-y-1/2 text-text-muted text-[0.9rem] pointer-events-none transition-all">Port</label>
                <span className="focus-border absolute bottom-0 left-1/2 w-0 h-0.5 bg-neon-accent transition-all -translate-x-1/2 peer-focus:w-[calc(100%-20px)]"></span>
              </div>
            </div>

            {/* Domain */}
            <div className="relative">
              <input type="text" id="domain" name="domain" placeholder=" "
                className="peer w-full pt-6 pb-2 px-4 bg-input-bg border border-border rounded-lg text-white text-[0.95rem] transition-all focus:outline-none focus:border-white/30 focus:bg-white/5"
                value={credentials.domain} onChange={handleInputChange} />
              <label htmlFor="domain" className="peer-label absolute left-4 top-1/2 -translate-y-1/2 text-text-muted text-[0.9rem] pointer-events-none transition-all">Public Domain (for URLs)</label>
              <span className="focus-border absolute bottom-0 left-1/2 w-0 h-0.5 bg-neon-accent transition-all -translate-x-1/2 peer-focus:w-[calc(100%-20px)]"></span>
            </div>

            {/* Password */}
            <div className="relative">
              <input type="password" id="password" name="password" required placeholder=" "
                className="peer w-full pt-6 pb-2 px-4 bg-input-bg border border-border rounded-lg text-white text-[0.95rem] transition-all focus:outline-none focus:border-white/30 focus:bg-white/5"
                autoComplete="new-password" value={credentials.password} onChange={handleInputChange} />
              <label htmlFor="password" className="peer-label absolute left-4 top-1/2 -translate-y-1/2 text-text-muted text-[0.9rem] pointer-events-none transition-all">Password</label>
              <span className="focus-border absolute bottom-0 left-1/2 w-0 h-0.5 bg-neon-accent transition-all -translate-x-1/2 peer-focus:w-[calc(100%-20px)]"></span>
            </div>

            {/* Error */}
            {errorMessage && (
              <div className="text-[#ff4757] bg-[#ff4757]/10 border border-[#ff4757]/30 p-4 rounded-lg text-sm flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-[#ff4757]/20 flex items-center justify-center text-xs font-bold shrink-0">!</span>
                {errorMessage}
              </div>
            )}

            {/* Connect Button */}
            <button onClick={handleConnect} disabled={isLoading}
              className="w-full py-4 font-bold rounded-xl cursor-pointer relative overflow-hidden transition-all text-black group disabled:opacity-50 disabled:cursor-not-allowed">
              <span className="relative z-20 uppercase tracking-widest text-[0.95rem]">
                {isLoading ? 'Connecting...' : 'Connect via SFTP'}
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-neon-accent to-[#0099ff] -z-10 group-hover:scale-105 group-hover:brightness-120 transition-all"></div>
              <div className="absolute top-0 -left-full w-1/2 h-full bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-12 animate-shimmer z-0"></div>
            </button>
          </section>
        </div>
      </div>
    );
  }

  // ============================================================
  // FILE MANAGER DASHBOARD
  // ============================================================
  return (
    <div className="w-full h-screen flex flex-col bg-brand-bg text-text-main font-sans overflow-hidden">

      {/* Top Bar */}
      <header className="shrink-0 bg-panel-bg backdrop-blur-xl border-b border-border px-6 py-3 flex items-center justify-between z-30">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold text-white tracking-tight">
            Hostinger<span className="text-neon-accent">SFTP</span>
          </h1>
          <span className="text-text-muted text-xs font-semibold tracking-wider uppercase hidden sm:block">Secure File Manager</span>
        </div>
        <div className="flex items-center gap-4">
          {isLoading && (
            <div className="flex items-center gap-2 text-neon-accent text-xs font-bold uppercase tracking-wider">
              <div className="w-3 h-3 border-2 border-neon-accent border-t-transparent rounded-full animate-spin"></div>
              Working
            </div>
          )}
          <span className="text-text-muted text-xs hidden md:block">{credentials.host}</span>
          <button onClick={handleLogout} className="py-2 px-4 rounded-lg border border-[#ff4757]/30 bg-[#ff4757]/10 text-[#ff4757] text-xs font-bold uppercase tracking-wider hover:bg-[#ff4757]/20 transition-all">
            Disconnect
          </button>
        </div>
      </header>

      {/* Breadcrumb Bar */}
      <div className="shrink-0 bg-black/30 border-b border-border/50 px-6 py-2.5 flex items-center gap-1 text-sm overflow-x-auto z-20">
        {breadcrumbs.map((seg, i) => {
          const pathUpTo = breadcrumbs.slice(0, i + 1).join('/');
          const isLast = i === breadcrumbs.length - 1;
          return (
            <span key={i} className="flex items-center gap-1 shrink-0">
              {i > 0 && <span className="text-text-muted/40 mx-1">/</span>}
              <button
                onClick={() => !isLast && loadFolder(pathUpTo)}
                className={`px-1.5 py-0.5 rounded transition-colors ${isLast ? 'text-neon-accent font-semibold cursor-default' : 'text-text-muted hover:text-white hover:bg-white/5 cursor-pointer'}`}
              >
                {seg}
              </button>
            </span>
          );
        })}
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="shrink-0 mx-6 mt-3 text-[#ff4757] bg-[#ff4757]/10 border border-[#ff4757]/30 p-3 rounded-lg text-sm flex items-center gap-3 z-20 animate-fadeIn">
          <span className="w-6 h-6 rounded-full bg-[#ff4757]/20 flex items-center justify-center text-xs font-bold shrink-0">!</span>
          <span className="flex-1">{errorMessage}</span>
          <button onClick={clearError} className="text-[#ff4757] hover:text-white text-lg leading-none">×</button>
        </div>
      )}

      {/* Main Layout */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left Sidebar */}
        <aside className="w-[250px] shrink-0 bg-panel-bg border-r border-border flex flex-col overflow-hidden hidden lg:flex">
          <div className="p-4 border-b border-border/50 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-widest text-text-muted">Folders</h3>
            <button onClick={() => setShowCreateFolder(true)} className="w-7 h-7 rounded-lg bg-neon-accent/10 border border-neon-accent/20 text-neon-accent flex items-center justify-center text-sm hover:bg-neon-accent/20 transition-all" title="New Folder">+</button>
          </div>

          {/* Create folder inline */}
          {showCreateFolder && (
            <div className="p-2.5 border-b border-border/50 flex gap-1.5 animate-fadeIn">
              <input type="text" placeholder="Folder name" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
                className="flex-1 min-w-0 py-2 px-2.5 bg-input-bg border border-border rounded-lg text-white text-xs focus:outline-none focus:border-neon-accent/50" autoFocus />
              <button onClick={handleCreateFolder} className="shrink-0 py-2 px-2.5 bg-neon-accent/20 text-neon-accent rounded-lg text-xs font-bold hover:bg-neon-accent/30 transition-colors">✓</button>
              <button onClick={() => { setShowCreateFolder(false); setNewFolderName(''); }} className="shrink-0 py-2 px-2.5 bg-white/5 text-text-muted rounded-lg text-xs hover:bg-white/10 transition-colors">✕</button>
            </div>
          )}

          {/* Sidebar folder list */}
          <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
            {/* Root home */}
            <button onClick={() => loadFolder('/home/u608833076/domains/theclubfarm.in/public_html/uploads')}
              className={`w-full text-left py-2.5 px-3 rounded-lg text-sm flex items-center gap-3 transition-all ${currentPath === '/home/u608833076/domains/theclubfarm.in/public_html/uploads' ? 'bg-neon-accent/10 text-neon-accent border border-neon-accent/20' : 'text-text-muted hover:bg-white/5 hover:text-white border border-transparent'}`}>
              <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" /></svg>
              <span className="truncate font-medium">Home (/uploads)</span>
            </button>

            {sidebarFolders.map(f => {
              const folderPath = `/home/u608833076/domains/theclubfarm.in/public_html/uploads/${f.name}`;
              const isActive = currentPath === folderPath || currentPath.startsWith(folderPath + '/');
              return (
                <div key={f.name} className="group flex items-center">
                  <button onClick={() => loadFolder(folderPath)}
                    className={`flex-1 text-left py-2.5 px-3 pl-7 rounded-lg text-sm flex items-center gap-3 transition-all ${isActive ? 'bg-neon-accent/10 text-neon-accent border border-neon-accent/20' : 'text-text-muted hover:bg-white/5 hover:text-white border border-transparent'}`}>
                    <svg className="w-3.5 h-3.5 shrink-0 text-[#ffd43b]" fill="currentColor" viewBox="0 0 20 20"><path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" /></svg>
                    <span className="truncate">{f.name}</span>
                  </button>
                  <button onClick={() => handleDeleteFolder(folderPath)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 mr-1 text-[#ff4757] hover:bg-[#ff4757]/20 rounded transition-all" title="Delete folder">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Toolbar */}
          <div className="shrink-0 px-6 py-3 bg-black/20 border-b border-border/30 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <div className="flex items-center gap-3 flex-wrap">
              {/* Search */}
              <div className="relative">
                <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                <input type="text" placeholder="Search files & folders..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  className="py-2 pl-9 pr-4 w-52 md:w-64 bg-input-bg border border-border rounded-lg text-white text-sm focus:outline-none focus:border-neon-accent/50 transition-colors" />
              </div>

              {/* Create Folder (mobile fallback) */}
              <button onClick={() => setShowCreateFolder(true)}
                className="py-2 px-4 rounded-lg border border-border bg-white/5 text-white text-xs font-bold uppercase tracking-wider hover:bg-white/10 transition-all flex items-center gap-2 lg:hidden">
                <span>+</span> Folder
              </button>
            </div>

            {/* Upload Bar */}
            <form onSubmit={handleUpload} className="flex items-center gap-3">
              <div className="relative">
                <input type="file" multiple ref={fileInputRef} onChange={e => setFiles(e.target.files)}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full" />
                <div className="py-2 px-4 rounded-lg border border-border bg-white/5 text-white text-xs font-semibold cursor-pointer hover:bg-white/10 transition-all whitespace-nowrap flex items-center gap-2">
                  <svg className="w-4 h-4 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                  {files && files.length > 0 ? <span className="text-neon-accent">{files.length} file(s)</span> : 'Choose Files'}
                </div>
              </div>
              <button type="submit" disabled={isLoading || !files}
                className="py-2 px-5 rounded-lg bg-gradient-to-r from-neon-accent to-[#0099ff] text-black text-xs font-bold uppercase tracking-wider disabled:opacity-40 hover:scale-[1.03] transition-transform whitespace-nowrap">
                Upload
              </button>
            </form>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-8">

            {/* Folders Grid */}
            {filteredFolders.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-text-muted mb-4 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" /></svg>
                  Folders ({filteredFolders.length})
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                  {filteredFolders.map(f => {
                    const folderPath = `${currentPath}/${f.name}`;
                    return (
                      <div key={f.name}
                        className="group relative bg-panel-bg border border-border/60 rounded-xl p-4 flex flex-col items-center gap-3 cursor-pointer hover:border-neon-accent/40 hover:bg-neon-accent/5 hover:-translate-y-0.5 transition-all"
                        onClick={() => navigateToFolder(f.name)}>
                        <svg className="w-10 h-10 text-[#ffd43b] group-hover:scale-110 transition-transform" fill="currentColor" viewBox="0 0 20 20"><path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" /></svg>
                        <span className="text-sm text-white font-medium truncate w-full text-center">{f.name}</span>
                        <button onClick={(e) => { e.stopPropagation(); handleDeleteFolder(folderPath); }}
                          className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#ff4757]/80 text-white flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-all hover:bg-[#ff4757] hover:scale-110"
                          title="Delete folder">×</button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Files Grid */}
            {filteredFiles.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-text-muted mb-4 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  Files ({filteredFiles.length})
                </h3>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
                  {filteredFiles.map((f, i) => {
                    const ext = f.name.split('.').pop().toLowerCase();
                    const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'ico', 'bmp'].includes(ext);
                    const url = buildUrl(f.name);
                    return (
                      <div key={f.name}
                        className="group bg-black/40 border border-border/60 rounded-xl overflow-hidden hover:border-neon-accent/40 hover:-translate-y-1 hover:shadow-[0_15px_30px_rgba(0,0,0,0.4),0_0_15px_rgba(0,240,255,0.15)] transition-all duration-300"
                        style={{ animationDelay: `${(i % 12) * 0.03}s` }}>
                        {/* Preview Area */}
                        <div className="h-[150px] bg-[#0b0f19] flex items-center justify-center overflow-hidden relative">
                          {isImage && url ? (
                            <img src={url} alt={f.name} loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                              onError={(e) => { e.target.style.display = 'none'; if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex'; }} />
                          ) : null}
                          <div className={`flex-col items-center justify-center gap-1 text-text-muted ${isImage && url ? 'hidden' : 'flex'}`}>
                            <span className="text-2xl font-bold uppercase tracking-widest opacity-30">{ext}</span>
                            <span className="text-xs opacity-25">{formatSize(f.size)}</span>
                          </div>
                          {/* Hover gradient */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        </div>

                        {/* File Info + Actions */}
                        <div className="p-3 border-t border-border/30 bg-panel-bg">
                          <p className="text-sm text-white font-medium truncate mb-2" title={f.name}>{f.name}</p>
                          <div className="flex items-center gap-1.5">
                            {url && (
                              <>
                                <a href={url} target="_blank" rel="noreferrer"
                                  className="py-1.5 px-2.5 rounded-md bg-white/5 border border-border text-text-muted text-[0.65rem] font-bold uppercase hover:text-white hover:bg-white/10 transition-all">
                                  Open
                                </a>
                                <button onClick={() => copyToClipboard(url)}
                                  className="py-1.5 px-2.5 rounded-md bg-white/5 border border-border text-text-muted text-[0.65rem] font-bold uppercase hover:text-neon-accent hover:bg-neon-accent/10 transition-all">
                                  Copy
                                </button>
                              </>
                            )}
                            <button onClick={() => handleDeleteFile(f.name)}
                              className="py-1.5 px-2.5 rounded-md bg-[#ff4757]/10 border border-[#ff4757]/20 text-[#ff4757] text-[0.65rem] font-bold uppercase hover:bg-[#ff4757]/20 transition-all ml-auto">
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Empty State */}
            {filteredFolders.length === 0 && filteredFiles.length === 0 && !isLoading && (
              <div className="flex flex-col items-center justify-center py-20 text-text-muted gap-4">
                <svg className="w-20 h-20 opacity-15" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                </svg>
                <p className="text-lg text-white/40 font-medium">
                  {searchQuery ? 'No results found' : 'This folder is empty'}
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default HostingerPanel;
