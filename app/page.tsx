"use client";

import React, { useState, useEffect, useRef } from 'react';
import { AlertTriangle, Plus, X, Filter, Megaphone, Layers, Trash2, Calendar, Paperclip, Download, Image as ImageIcon, Video, Timer, Edit2, AlertCircle, Bold, Underline, List, Link as LinkIcon, Maximize2, Search, ArrowDownUp } from 'lucide-react';

const STRUCTURA_OSUT = {
  GENERAL: ["Toată lumea"],
  SERVICIU: ["IT", "Financiar", "Imagine", "Media", "Tehnic-Administrativ"],
  PROIECT: ["Gala Aniversară", "ESU", "InfoTech", "PoliHack", "Viitor Inginer"],
  DIRECTIE: ["Cultural", "Divertisment", "Educațional", "Sport și Sănătate", "Tineret"],
  ADMINISTRATIV: ["Toată lumea"]
};

type ExpiryAction = "DELETE" | "KEEP_24H" | "KEEP_FOREVER";
type MediaItem = { url: string; type: string; name: string };
type SortOrder = "NEWEST" | "OLDEST";

const INITIAL_EVENTS = [
  { 
    id: 1, 
    title: "Update Platformă", 
    content: "Am adăugat funcționalități noi pentru modulul de anunțuri.<br><br><b>Noutăți:</b><ul><li>Sortare după dată</li><li>Încărcare multiplă de fișiere</li><li>Scrollbar personalizat ajustat la colțuri</li></ul>", 
    scope: "ADMINISTRATIV", 
    target: "Toată lumea", 
    time: "Acum 5 minute",
    validUntil: "2026-12-31T20:00",
    expiryAction: "KEEP_FOREVER" as ExpiryAction,
    media: [] as MediaItem[]
  }
];

const removeDiacritics = (str: string) => {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
};

export default function OsutHub() {
  const [events, setEvents] = useState(INITIAL_EVENTS);
  const [activeFilter, setActiveFilter] = useState("TOATE");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("NEWEST");
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [lightbox, setLightbox] = useState<MediaItem | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({ 
    title: "", 
    content: "", 
    scope: "GENERAL" as keyof typeof STRUCTURA_OSUT, 
    target: STRUCTURA_OSUT["GENERAL"][0],
    validUntil: "",
    expiryAction: "DELETE" as ExpiryAction,
    media: [] as MediaItem[]
  });

  useEffect(() => {
    if (isModalOpen && editorRef.current) {
      editorRef.current.innerHTML = formData.content;
    }
  }, [isModalOpen]);

  useEffect(() => {
    const autoCleanExpiredEvents = () => {
      const now = new Date();
      setEvents(currentEvents => 
        currentEvents.filter(event => {
          if (!event.validUntil) return true;
          const expiryDate = new Date(event.validUntil);
          if (now <= expiryDate) return true;
          if (event.expiryAction === "DELETE") return false;
          if (event.expiryAction === "KEEP_24H") {
            const expiryPlus24h = new Date(expiryDate.getTime() + 24 * 60 * 60 * 1000);
            if (now > expiryPlus24h) return false;
            return true;
          }
          if (event.expiryAction === "KEEP_FOREVER") return true;
          return true;
        })
      );
    };

    autoCleanExpiredEvents();
    const interval = setInterval(autoCleanExpiredEvents, 60000); 
    return () => clearInterval(interval);
  }, []);

  const getTimeLeft = (expiryDate: string) => {
    if (!expiryDate) return null;
    const now = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry.getTime() - now.getTime();

    if (diffTime <= 0) return "Expirat";

    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor((diffTime % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    if (diffDays > 0) return `Valabil încă ${diffDays} ${diffDays === 1 ? 'zi' : 'zile'}`;
    if (diffHours > 0) return `Valabil încă ${diffHours} ${diffHours === 1 ? 'oră' : 'ore'}`;
    return "Expiră în curând";
  };

  const processedEvents = events
    .filter(e => activeFilter === "TOATE" || e.scope === activeFilter)
    .filter(e => {
      if (!searchQuery) return true;
      const lowerQuery = removeDiacritics(searchQuery.toLowerCase());
      const safeTitle = removeDiacritics(e.title.toLowerCase());
      const safeContent = removeDiacritics(e.content.toLowerCase());
      return safeTitle.includes(lowerQuery) || safeContent.includes(lowerQuery);
    })
    .sort((a, b) => {
      if (sortOrder === "NEWEST") return b.id - a.id;
      return a.id - b.id;
    });

  const handleDelete = (id: number) => {
    setEvents(events.filter(event => event.id !== id));
  };

  const handleEditClick = (eventToEdit: any) => {
    setEditId(eventToEdit.id);
    setFormData({
      title: eventToEdit.title,
      content: eventToEdit.content,
      scope: eventToEdit.scope,
      target: eventToEdit.target,
      validUntil: eventToEdit.validUntil || "",
      expiryAction: eventToEdit.expiryAction || "DELETE",
      media: eventToEdit.media || []
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditId(null);
    setFormData({ title: "", content: "", scope: "GENERAL", target: STRUCTURA_OSUT["GENERAL"][0], validUntil: "", expiryAction: "DELETE", media: [] });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      const newMediaItems = files.map(file => {
        const url = URL.createObjectURL(file);
        let type = "doc";
        if (file.type.startsWith("image/")) type = "image";
        else if (file.type.startsWith("video/")) type = "video";
        return { url, type, name: file.name };
      });
      setFormData(prev => ({ ...prev, media: [...prev.media, ...newMediaItems] }));
    }
  };

  const removeMediaItem = (indexToRemove: number) => {
    setFormData(prev => ({
      ...prev,
      media: prev.media.filter((_, index) => index !== indexToRemove)
    }));
  };

  const formatText = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    if (editorRef.current) {
      editorRef.current.focus();
      setFormData({ ...formData, content: editorRef.current.innerHTML });
    }
  };

  const insertLink = () => {
    const url = prompt("Introduceți adresa URL (ex: https://osut.ro):");
    if (url) {
      formatText('createLink', url);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.content) return;

    if (editId !== null) {
      setEvents(events.map(event => event.id === editId ? { ...event, ...formData } : event));
    } else {
      const newEvent = {
        id: Date.now(),
        title: formData.title,
        content: formData.content,
        scope: formData.scope,
        target: formData.target,
        time: "Chiar acum",
        validUntil: formData.validUntil,
        expiryAction: formData.expiryAction,
        media: formData.media
      };
      setEvents([newEvent, ...events]);
    }
    closeModal();
  };

  return (
    <main className="min-h-screen bg-[#020202] text-white p-4 md:p-8 font-sans relative overflow-x-hidden">
      
    
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          height: 8px;
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.02);
          border-radius: 10px;
          margin: 16px; /* Distanțează track-ul de marginile rotunjite ale părintelui */
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
          transition: background 0.3s;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(220, 38, 38, 0.6);
        }
      `}} />

     
      <div className="max-w-5xl mx-auto w-full flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-white/5 pb-8 mb-8 gap-6">
        <div className="flex items-center gap-4">
          <div className="bg-red-600 p-2.5 rounded-xl shadow-[0_0_20px_rgba(220,38,38,0.4)]">
            <AlertTriangle size={28} className="text-white" strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic leading-none">OSUT</h1>
            <p className="text-[10px] text-zinc-500 font-bold tracking-[0.3em] uppercase mt-1 italic">Anunțuri</p>
          </div>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-red-600 hover:bg-red-700 hover:scale-105 active:scale-95 px-8 py-3 rounded-full font-bold text-xs transition-all flex items-center gap-2 shadow-[0_0_25px_rgba(220,38,38,0.3)] border border-red-500/50 whitespace-nowrap">
          <Plus size={18} /> PUBLICĂ ANUNȚ
        </button>
      </div>

      
      <div className="max-w-5xl mx-auto w-full flex flex-col md:flex-row md:justify-between items-start md:items-center gap-4 mb-8 border-b border-white/5 pb-6">
        <div className="flex items-center gap-3 overflow-x-auto pb-2 custom-scrollbar w-full md:w-auto">
          <Filter size={16} className="text-zinc-600 mr-1 shrink-0" />
          {["TOATE", "GENERAL", "SERVICIU", "PROIECT", "DIRECTIE", "ADMINISTRATIV"].map((filtru) => (
            <button key={filtru} onClick={() => setActiveFilter(filtru)} className={`px-4 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap border shrink-0 ${activeFilter === filtru ? "bg-red-600/10 border-red-600 text-red-500 shadow-[0_0_20px_rgba(220,38,38,0.3)]" : "bg-zinc-900/50 border-white/5 text-zinc-500 hover:text-zinc-300 hover:border-white/20"}`}>
              {filtru === "TOATE" ? "TOATE" : filtru}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input 
              type="text" 
              placeholder="Caută anunțuri..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-900/50 border border-white/5 rounded-xl pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-red-600/50 transition-all placeholder:text-zinc-600"
            />
          </div>
          <button 
            onClick={() => setSortOrder(prev => prev === "NEWEST" ? "OLDEST" : "NEWEST")}
            className="flex items-center justify-center gap-2 bg-zinc-900/50 border border-white/5 hover:bg-zinc-800 px-4 py-2 rounded-xl text-xs font-black text-zinc-400 hover:text-white transition-all shrink-0 w-full sm:w-auto"
            title="Sortează Cronologic"
          >
            <ArrowDownUp size={16} />
            <span>{sortOrder === "NEWEST" ? "Cele mai noi" : "Cele mai vechi"}</span>
          </button>
        </div>
      </div>

    
      <div className="max-w-5xl mx-auto w-full grid gap-8">
        {processedEvents.length === 0 ? (
          <div className="text-center py-20 bg-zinc-900/10 rounded-3xl border border-white/5">
            <Megaphone size={48} className="mx-auto text-zinc-800 mb-4" />
            <p className="text-zinc-600 font-medium italic">Niciun anunț găsit.</p>
          </div>
        ) : (
          processedEvents.map((anunt) => {
            const timeStatus = getTimeLeft(anunt.validUntil);
            const isExpired = timeStatus === "Expirat";

            const imagesAndVideos = anunt.media?.filter(m => m.type === 'image' || m.type === 'video') || [];
            const documents = anunt.media?.filter(m => m.type === 'doc') || [];

            return (
              <div key={anunt.id} className={`group relative bg-[#0a0a0a] border p-6 sm:p-8 rounded-3xl transition-all duration-500 overflow-hidden ${isExpired ? "border-red-900/30 opacity-75 grayscale-30 hover:grayscale-0" : "border-white/5 hover:border-red-600/40 hover:shadow-[0_0_50px_rgba(220,38,38,0.1)]"}`}>
                
                <div className="absolute top-4 right-4 sm:top-6 sm:right-6 flex gap-2 z-20">
                  <button onClick={() => handleEditClick(anunt)} className="bg-zinc-900/80 backdrop-blur-md border border-white/5 text-zinc-400 hover:text-white hover:bg-zinc-800 p-2.5 rounded-xl transition-all shadow-lg" title="Editează">
                    <Edit2 size={18} />
                  </button>
                  <button onClick={() => handleDelete(anunt.id)} className="bg-red-950/80 backdrop-blur-md border border-red-900/50 text-red-500 hover:text-white hover:bg-red-600 p-2.5 rounded-xl transition-all shadow-lg" title="Șterge">
                    <Trash2 size={18} />
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:justify-between items-start mb-6 gap-4 pr-24 sm:pr-32">
                  <div className="flex flex-wrap gap-2 sm:gap-3">
                    <span className={`text-[10px] font-black py-1 px-3 rounded-full tracking-widest uppercase border ${anunt.scope === 'GENERAL' || anunt.scope === 'ADMINISTRATIV' ? 'bg-red-600/10 border-red-600/50 text-red-500' : 'bg-zinc-900 border-white/5 text-zinc-400'}`}>
                      {anunt.scope}
                    </span>
                    {anunt.scope !== 'GENERAL' && anunt.scope !== 'ADMINISTRATIV' && (
                      <span className="text-[10px] font-bold py-1 px-3 bg-zinc-900 border border-white/5 text-zinc-500 rounded-full uppercase flex items-center gap-1">
                        <Layers size={10} /> {anunt.target}
                      </span>
                    )}
                    {anunt.validUntil && (
                      <span className={`text-[10px] font-black py-1 px-3 rounded-full uppercase flex items-center gap-1 border ${isExpired ? 'bg-zinc-900/80 border-zinc-700 text-zinc-500' : 'bg-red-600/5 border-red-600/20 text-red-400 shadow-[0_0_10px_rgba(220,38,38,0.1)]'}`}>
                        {isExpired ? <AlertCircle size={10} /> : <Timer size={10} />}
                        {timeStatus}
                      </span>
                    )}
                  </div>
                </div>
                
                <h2 className={`text-2xl md:text-3xl font-black mb-4 transition-colors tracking-tighter ${isExpired ? 'text-zinc-400' : 'text-white'}`}>
                  {anunt.title}
                </h2>
                
                <div 
                  className={`text-sm sm:text-base leading-relaxed max-w-4xl font-medium [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-4 [&_b]:font-black [&_b]:text-white [&_u]:underline [&_a]:text-red-500 [&_a]:underline hover:[&_a]:text-red-400 ${isExpired ? 'text-zinc-500' : 'text-zinc-400'} ${(imagesAndVideos.length > 0 || documents.length > 0) ? 'mb-6' : ''}`}
                  dangerouslySetInnerHTML={{ __html: anunt.content }} 
                />

              
                {(imagesAndVideos.length > 0 || documents.length > 0) && (
                  <div className="pt-6 sm:pt-8 border-t border-white/5">
                    
                    {imagesAndVideos.length > 0 && (
                      <div className="flex gap-4 overflow-x-auto pb-4 mb-4 snap-x custom-scrollbar">
                        {imagesAndVideos.map((item, idx) => (
                          <div 
                            key={idx} 
                            onClick={() => setLightbox(item)} 
                            className="relative shrink-0 w-60 h-40 sm:w-75 sm:h-50 rounded-2xl overflow-hidden border border-white/5 bg-black snap-start group/media shadow-xl cursor-pointer"
                          >
                            {item.type === 'image' && <img src={item.url} alt="Atasament" className="w-full h-full object-cover transition-transform duration-500 group-hover/media:scale-105 opacity-90 group-hover/media:opacity-100" />}
                            {item.type === 'video' && <video src={item.url} className="w-full h-full object-cover opacity-90 group-hover/media:opacity-100" />}
                            
                            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/media:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                              <Maximize2 size={32} className="text-white/70" />
                            </div>

                            <a 
                              href={item.url} 
                              download={item.name}
                              onClick={(e) => e.stopPropagation()} 
                              className="absolute top-3 right-3 bg-zinc-900/80 hover:bg-red-600 p-2 rounded-lg text-zinc-300 hover:text-white backdrop-blur-sm transition-all shadow-lg opacity-100 sm:opacity-0 sm:group-hover/media:opacity-100 z-10"
                              title="Descarcă Fișierul"
                            >
                              <Download size={18} />
                            </a>
                          </div>
                        ))}
                      </div>
                    )}

                    {documents.length > 0 && (
                      <div className="flex flex-col gap-3 max-h-40 overflow-y-auto custom-scrollbar pr-2">
                        {documents.map((item, idx) => (
                          <a key={idx} href={item.url} download={item.name} className="flex items-center justify-between gap-4 bg-zinc-900/50 border border-white/5 p-3 rounded-2xl transition-all hover:bg-zinc-800 shadow-lg group/link w-full sm:w-fit sm:min-w-75">
                            <div className="flex items-center gap-3 overflow-hidden">
                              <div className="bg-red-600/10 p-2 rounded-xl text-red-500 border border-red-600/20 shrink-0"><Paperclip size={18} /></div>
                              <div>
                                <p className="text-xs sm:text-sm font-black text-zinc-200 truncate max-w-45 sm:max-w-62.5">{item.name}</p>
                                <p className="text-[9px] text-zinc-600 uppercase font-bold">Descarcă document</p>
                              </div>
                            </div>
                            <Download size={16} className="text-zinc-600 group-hover/link:text-red-500 shrink-0 ml-4" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

     
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm flex justify-center items-center p-4 z-50">
          <div className="w-[95%] max-w-xl bg-[#0a0a0a] border border-white/10 rounded-3xl shadow-[0_0_50px_rgba(220,38,38,0.15)] flex flex-col max-h-[90vh] overflow-hidden">
            
            <div className="p-5 sm:p-6 border-b border-white/5 flex justify-between items-center shrink-0">
              <h2 className="text-2xl font-black italic uppercase tracking-tighter">
                {editId ? (<span>Editează <span className="text-red-600">Anunțul</span></span>) : (<span>Anunț <span className="text-red-600">Nou</span></span>)}
              </h2>
              <button onClick={closeModal} className="text-zinc-500 hover:text-white transition-colors bg-zinc-900 hover:bg-zinc-800 p-2 rounded-full border border-white/5">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleFormSubmit} className="p-5 sm:p-6 flex flex-col gap-5 overflow-y-auto custom-scrollbar">
              
              <div>
                <label className="block text-[10px] font-black text-zinc-500 mb-1.5 uppercase tracking-widest">Titlu Subiect</label>
                <input type="text" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} className="w-full bg-zinc-900 border border-white/5 rounded-xl p-3 text-white text-sm focus:border-red-600/50 outline-none transition-all" required />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-zinc-500 mb-1.5 uppercase">Domeniu</label>
                  <select value={formData.scope} onChange={(e) => setFormData({...formData, scope: e.target.value as any, target: STRUCTURA_OSUT[e.target.value as keyof typeof STRUCTURA_OSUT][0]})} className="w-full bg-zinc-900 border border-white/5 rounded-xl p-3 text-white text-sm outline-none cursor-pointer">
                    {Object.keys(STRUCTURA_OSUT).map(scope => <option key={scope} value={scope}>{scope}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-zinc-500 mb-1.5 uppercase">Țintă</label>
                  <select value={formData.target} onChange={(e) => setFormData({...formData, target: e.target.value})} className="w-full bg-zinc-900 border border-white/5 rounded-xl p-3 text-white text-sm outline-none disabled:opacity-30 cursor-pointer" disabled={formData.scope === "GENERAL" || formData.scope === "ADMINISTRATIV"}>
                    {STRUCTURA_OSUT[formData.scope].map(target => <option key={target} value={target}>{target}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-zinc-500 mb-1.5 uppercase flex items-center gap-1"><Calendar size={12}/> Expiră la (Dată/Oră)</label>
                  <input type="datetime-local" value={formData.validUntil} onChange={(e) => setFormData({...formData, validUntil: e.target.value})} className="w-full bg-zinc-900 border border-white/5 rounded-xl p-3 text-white text-sm outline-none scheme-dark focus:border-red-600/50" />
                </div>
                {formData.validUntil && (
                  <div className="animate-in fade-in duration-300">
                    <label className="text-[10px] font-black text-zinc-500 mb-1.5 uppercase flex items-center gap-1"><Timer size={12}/> Acțiune</label>
                    <select value={formData.expiryAction} onChange={(e) => setFormData({...formData, expiryAction: e.target.value as ExpiryAction})} className="w-full bg-zinc-900 border border-white/5 rounded-xl p-3 text-white text-sm outline-none cursor-pointer focus:border-red-600/50">
                      <option value="DELETE">Șterge Automat</option>
                      <option value="KEEP_24H">Păstrează 24h</option>
                      <option value="KEEP_FOREVER">Păstrează Definitiv</option>
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-black text-zinc-500 mb-1.5 uppercase">Mesaj Central</label>
                <div className="border border-white/5 rounded-xl overflow-hidden focus-within:border-red-600/50 transition-all bg-zinc-900">
                  <div className="flex gap-1 bg-zinc-800/50 p-1.5 border-b border-white/5">
                    <button type="button" onClick={() => formatText('bold')} className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-700 rounded-lg" title="Bold"><Bold size={14}/></button>
                    <button type="button" onClick={() => formatText('underline')} className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-700 rounded-lg" title="Underline"><Underline size={14}/></button>
                    <button type="button" onClick={() => formatText('insertUnorderedList')} className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-700 rounded-lg" title="Listă"><List size={14}/></button>
                    <div className="w-px h-4 bg-zinc-700 my-auto mx-1"></div>
                    <button type="button" onClick={insertLink} className="p-1.5 text-zinc-400 hover:text-blue-400 hover:bg-zinc-700 rounded-lg" title="Adaugă Link"><LinkIcon size={14}/></button>
                  </div>
                  <div
                    ref={editorRef}
                    contentEditable
                    className="w-full p-3 text-white text-sm min-h-25 outline-none [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-2 [&_b]:font-black [&_u]:underline [&_a]:text-red-500 [&_a]:underline custom-scrollbar overflow-y-auto"
                    onInput={(e) => setFormData({...formData, content: e.currentTarget.innerHTML})}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <div className="border-2 border-dashed border-white/5 rounded-xl p-4 text-center hover:border-red-600/40 relative transition-all bg-zinc-900/50 cursor-pointer">
                  <input type="file" onChange={handleFileUpload} multiple accept="image/*,video/*,.pdf,.doc,.docx" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Plus size={20} className="text-zinc-500" />
                    <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Atașează Fișiere</p>
                  </div>
                </div>

                {formData.media.length > 0 && (
                  <div className="flex flex-col gap-2 max-h-30 overflow-y-auto p-1 custom-scrollbar">
                    {formData.media.map((file, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-zinc-900 border border-white/5 p-2 rounded-lg">
                        <div className="flex items-center gap-2 overflow-hidden">
                          {file.type === 'image' && <ImageIcon size={14} className="text-red-500 shrink-0"/>}
                          {file.type === 'video' && <Video size={14} className="text-red-500 shrink-0"/>}
                          {file.type === 'doc' && <Paperclip size={14} className="text-red-500 shrink-0"/>}
                          <span className="text-xs text-zinc-300 truncate">{file.name}</span>
                        </div>
                        <button type="button" onClick={() => removeMediaItem(idx)} className="text-zinc-500 hover:text-red-500 p-1 rounded-md hover:bg-zinc-800 shrink-0 z-20 relative">
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              <button type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white font-black py-4 rounded-xl shadow-[0_10px_30px_rgba(220,38,38,0.3)] text-xs uppercase tracking-widest mt-2 shrink-0">
                {editId ? "Salvează Modificările" : "Publică Anunțul"}
              </button>
            </form>
          </div>
        </div>
      )}

     
      {lightbox && (
        <div className="fixed inset-0 z-100 bg-black/90 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in" onClick={() => setLightbox(null)}>
          <button className="absolute top-6 right-6 text-white/50 hover:text-white bg-white/10 hover:bg-white/20 p-3 rounded-full transition-all z-50" onClick={(e) => { e.stopPropagation(); setLightbox(null); }}>
            <X size={24} />
          </button>
          <div className="relative flex items-center justify-center w-auto max-w-[90vw] md:max-w-3xl lg:max-w-4xl max-h-[80vh] bg-black/50 p-2 sm:p-4 rounded-3xl border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)]" onClick={(e) => e.stopPropagation()}>
            {lightbox.type === 'image' && (
              <img src={lightbox.url} alt="Zoomed" className="max-w-full max-h-[75vh] object-contain rounded-2xl" />
            )}
            {lightbox.type === 'video' && (
              <video src={lightbox.url} controls autoPlay className="max-w-full max-h-[75vh] rounded-2xl outline-none" />
            )}
          </div>
        </div>
      )}
    </main>
  );
}