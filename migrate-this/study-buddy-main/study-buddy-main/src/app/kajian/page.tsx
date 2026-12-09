'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import PdfModal from '@/components/PdfModal';
import ComboboxInput from '@/components/ComboboxInput';
import CustomFilterSelect from '@/components/CustomFilterSelect';
import {
  Mic,
  Plus,
  Trash2,
  Edit3,
  X,
  Check,
  ArrowLeft,
  Search,
  FileText,
  Calendar,
  User,
  Eye,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Map as MapIcon,
  Info,
  Compass,
  Locate,
  Loader2,
} from 'lucide-react';

interface KajianItem {
  id: string;
  title: string;
  speaker?: string;
  date?: string;
  summary?: string;
  media_url?: string;
  location?: string;
  latitude?: number | null;
  longitude?: number | null;
}

// Hook untuk memuat Leaflet secara independen
function useLeaflet() {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (window.L) {
      setLoaded(true);
      return;
    }

    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    if (!document.getElementById('leaflet-js')) {
      const script = document.createElement('script');
      script.id = 'leaflet-js';
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = () => setLoaded(true);
      document.body.appendChild(script);
    }
  }, []);

  return loaded;
}

// Peta Utama Interaktif (Memuat Pin Lokasi Kajian)
function InteractiveMainMap({
  items,
  onSelectKajian,
}: {
  items: KajianItem[];
  onSelectKajian: (item: KajianItem) => void;
}) {
  const isLeafletReady = useLeaflet();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  const itemsWithCoords = useMemo(
    () => items.filter((item) => item.latitude != null && item.longitude != null),
    [items]
  );

  useEffect(() => {
    if (!isLeafletReady || !mapRef.current || itemsWithCoords.length === 0) return;

    const L = window.L;

    if (!mapInstanceRef.current) {
      const map = L.map(mapRef.current).setView(
        [itemsWithCoords[0].latitude!, itemsWithCoords[0].longitude!],
        12
      );

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    map.eachLayer((layer: any) => {
      if (layer instanceof L.Marker) {
        map.removeLayer(layer);
      }
    });

    const bounds = L.latLngBounds([]);

    itemsWithCoords.forEach((item) => {
      const lat = item.latitude!;
      const lng = item.longitude!;
      bounds.extend([lat, lng]);

      const marker = L.marker([lat, lng]).addTo(map);

      const popupContent = document.createElement('div');
      popupContent.className = 'p-1 text-slate-800 font-sans';
      popupContent.innerHTML = `
        <strong style="font-size: 13px; display: block; margin-bottom: 2px;">${item.title}</strong>
        <span style="font-size: 11px; color: #64748b; display: block;">📍 ${item.location || 'Lokasi Kajian'}</span>
        ${item.speaker ? `<span style="font-size: 11px; color: #2563eb; display: block;">👤 ${item.speaker}</span>` : ''}
        <button id="btn-detail-${item.id}" style="margin-top: 6px; padding: 4px 8px; font-size: 11px; background: #2563eb; color: #fff; border: none; border-radius: 6px; cursor: pointer; width: 100%;">
          Lihat Detail
        </button>
      `;

      popupContent.querySelector(`#btn-detail-${item.id}`)?.addEventListener('click', () => {
        onSelectKajian(item);
      });

      marker.bindPopup(popupContent);
    });

    if (itemsWithCoords.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    }
  }, [isLeafletReady, itemsWithCoords, onSelectKajian]);

  if (itemsWithCoords.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-400 bg-white dark:bg-slate-900">
        <Compass className="mx-auto mb-2 text-slate-300 dark:text-slate-700" size={28} />
        Belum ada lokasi kajian dengan pin peta. Buat/edit kajian dan simpan lokasi menggunakan GPS, ketik manual, atau klik peta.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
          <MapIcon size={16} className="text-emerald-500" />
          Peta Interaktif Kajian Tersimpan ({itemsWithCoords.length} Titik Pin)
        </h3>
      </div>
      <div
        ref={mapRef}
        className="h-64 w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 z-0"
      />
    </div>
  );
}

// Pemilih Lokasi di Form Tambah/Edit (Akses GPS, Klik Peta, dan Input Manual Lat/Lng)
function LocationPickerMap({
  lat,
  lng,
  onChange,
}: {
  lat: number | null;
  lng: number | null;
  onChange: (lat: number | null, lng: number | null) => void;
}) {
  const isLeafletReady = useLeaflet();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const [loadingGps, setLoadingGps] = useState(false);

  // State lokal untuk input teks agar pengetikan manual mulus
  const [latInput, setLatInput] = useState<string>(lat !== null ? String(lat) : '');
  const [lngInput, setLngInput] = useState<string>(lng !== null ? String(lng) : '');

  // Sinkronisasi state lokal jika props lat/lng berubah (misal dari GPS atau klik peta)
  useEffect(() => {
    setLatInput(lat !== null ? String(lat) : '');
  }, [lat]);

  useEffect(() => {
    setLngInput(lng !== null ? String(lng) : '');
  }, [lng]);

  const defaultLat = lat ?? -6.2088;
  const defaultLng = lng ?? 106.8456;

  // Fungsi Deteksi Lokasi Terkini (GPS)
  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolokasi tidak didukung oleh browser Anda.');
      return;
    }

    setLoadingGps(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        onChange(latitude, longitude);
        setLoadingGps(false);
      },
      (error) => {
        console.error('Error getting location:', error);
        setLoadingGps(false);
        let msg = 'Gagal mengambil lokasi terkini.';
        if (error.code === error.PERMISSION_DENIED) {
          msg = 'Akses lokasi ditolak. Harap izinkan akses lokasi di pengaturan browser Anda.';
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          msg = 'Informasi lokasi GPS tidak tersedia.';
        } else if (error.code === error.TIMEOUT) {
          msg = 'Waktu permintaan lokasi GPS habis.';
        }
        alert(msg);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Handler Perubahan Input Manual Latitude
  const handleLatInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLatInput(val);

    if (val === '') {
      onChange(null, lng);
    } else {
      const parsed = parseFloat(val);
      if (!isNaN(parsed)) {
        onChange(parsed, lng);
      }
    }
  };

  // Handler Perubahan Input Manual Longitude
  const handleLngInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLngInput(val);

    if (val === '') {
      onChange(lat, null);
    } else {
      const parsed = parseFloat(val);
      if (!isNaN(parsed)) {
        onChange(lat, parsed);
      }
    }
  };

  useEffect(() => {
    if (!isLeafletReady || !mapRef.current) return;

    const L = window.L;

    if (!mapInstanceRef.current) {
      const map = L.map(mapRef.current).setView([defaultLat, defaultLng], lat ? 15 : 10);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      map.on('click', (e: any) => {
        const { lat: clickLat, lng: clickLng } = e.latlng;
        onChange(clickLat, clickLng);
      });

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    if (lat != null && lng != null) {
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      } else {
        markerRef.current = L.marker([lat, lng], { draggable: true }).addTo(map);
        markerRef.current.on('dragend', (e: any) => {
          const position = e.target.getLatLng();
          onChange(position.lat, position.lng);
        });
      }
      map.setView([lat, lng], map.getZoom() > 10 ? map.getZoom() : 15);
    } else if (markerRef.current) {
      map.removeLayer(markerRef.current);
      markerRef.current = null;
    }
  }, [isLeafletReady, lat, lng, onChange]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          Koordinat & Pemilih Lokasi Kajian
        </label>
        
        {/* Tombol Deteksi Lokasi GPS Terkini */}
        <button
          type="button"
          onClick={handleGetCurrentLocation}
          disabled={loadingGps}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800 rounded-xl transition disabled:opacity-50"
        >
          {loadingGps ? (
            <Loader2 size={14} className="animate-spin text-emerald-600" />
          ) : (
            <Locate size={14} className="text-emerald-600 dark:text-emerald-400" />
          )}
          <span>{loadingGps ? 'Mencari Lokasi...' : 'Gunakan Lokasi Saat Ini'}</span>
        </button>
      </div>

      {/* Input Manual Latitude & Longitude */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            Latitude (Lintang)
          </label>
          <input
            type="number"
            step="any"
            placeholder="-6.2088"
            value={latInput}
            onChange={handleLatInputChange}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            Longitude (Bujur)
          </label>
          <input
            type="number"
            step="any"
            placeholder="106.8456"
            value={lngInput}
            onChange={handleLngInputChange}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span>Gunakan tombol GPS, ketik koordinat di atas, atau klik langsung pada peta.</span>
        {lat != null && lng != null && (
          <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <Check size={12} /> Pin Terpasang
          </span>
        )}
      </div>

      <div
        ref={mapRef}
        className="h-52 w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 z-0 bg-slate-100 dark:bg-slate-950"
      />
    </div>
  );
}

export default function KajianPage() {
  const [kajianList, setKajianList] = useState<KajianItem[]>([]);
  const [loading, setLoading] = useState(true);

  // State Filter & Pencarian
  const [search, setSearch] = useState('');
  const [selectedSpeaker, setSelectedSpeaker] = useState<string>('Semua');
  const [selectedLocation, setSelectedLocation] = useState<string>('Semua');
  const [hasPdfOnly, setHasPdfOnly] = useState(false);

  // State Paginasi
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6; 

  // State Form Tambah / Edit
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [summary, setSummary] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [existingFileUrl, setExistingFileUrl] = useState<string>('');

  // State Modal Detail Kajian & Pratinjau PDF
  const [detailKajian, setDetailKajian] = useState<KajianItem | null>(null);
  const [selectedPdf, setSelectedPdf] = useState<{ url: string; title: string } | null>(null);

  const router = useRouter();

  const fetchKajian = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/login');
      return;
    }

    const { data, error } = await supabase
      .from('kajian')
      .select('*')
      .order('date', { ascending: false, nullsFirst: false });

    if (error) {
      console.error('Gagal mengambil data kajian:', error);
    } else {
      setKajianList(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchKajian();
  }, []);

  const speakersList = useMemo(() => {
    const spks = kajianList
      .map((item) => item.speaker?.trim())
      .filter((s): s is string => Boolean(s));
    return ['Semua', ...Array.from(new Set(spks))];
  }, [kajianList]);

  const locationsList = useMemo(() => {
    const locs = kajianList
      .map((item) => item.location?.trim())
      .filter((l): l is string => Boolean(l));
    return ['Semua', ...Array.from(new Set(locs))];
  }, [kajianList]);

  const availableSpeakers = useMemo(() => speakersList.filter(s => s !== 'Semua'), [speakersList]);
  const availableLocations = useMemo(() => locationsList.filter(l => l !== 'Semua'), [locationsList]);

  const filteredKajian = useMemo(() => {
    return kajianList.filter((item) => {
      const searchLower = search.toLowerCase();
      const matchesSearch =
        (item.title || '').toLowerCase().includes(searchLower) ||
        (item.speaker || '').toLowerCase().includes(searchLower) ||
        (item.summary || '').toLowerCase().includes(searchLower);

      const matchesSpeaker =
        selectedSpeaker === 'Semua' || item.speaker === selectedSpeaker;
        
      const matchesLocation =
        selectedLocation === 'Semua' || item.location === selectedLocation;

      const matchesPdf = !hasPdfOnly || Boolean(item.media_url);

      return matchesSearch && matchesSpeaker && matchesLocation && matchesPdf;
    });
  }, [kajianList, search, selectedSpeaker, selectedLocation, hasPdfOnly]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedSpeaker, selectedLocation, hasPdfOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredKajian.length / itemsPerPage));
  
  const paginatedKajian = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredKajian.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredKajian, currentPage]);

  const handleResetFilter = () => {
    setSearch('');
    setSelectedSpeaker('Semua');
    setSelectedLocation('Semua');
    setHasPdfOnly(false);
    setCurrentPage(1);
  };

  const uploadPDF = async (fileToUpload: File): Promise<string | null> => {
    try {
      setUploading(true);
      const fileExt = fileToUpload.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `catatan-pdf/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('kajian-files')
        .upload(filePath, fileToUpload);

      if (uploadError) {
        console.error('Gagal upload file:', uploadError);
        return null;
      }

      const { data } = supabase.storage.from('kajian-files').getPublicUrl(filePath);
      return data.publicUrl;
    } catch (err) {
      console.error('Upload Error:', err);
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    let finalFileUrl = existingFileUrl;

    if (file) {
      const uploadedUrl = await uploadPDF(file);
      if (uploadedUrl) {
        finalFileUrl = uploadedUrl;
      }
    }

    const payload: Record<string, any> = {
      title: title.trim(),
      speaker: speaker.trim() || null,
      date: date || null,
      location: location.trim() || null,
      summary: summary.trim() || null,
      media_url: finalFileUrl || null,
      latitude: latitude,
      longitude: longitude,
    };

    if (editingId) {
      const { error } = await supabase
        .from('kajian')
        .update(payload)
        .eq('id', editingId);

      if (error) {
        console.error('Error Update:', error);
        alert(`Gagal memperbarui: ${error.message}`);
      } else {
        resetForm();
        fetchKajian();
      }
    } else {
      const { error } = await supabase.from('kajian').insert([
        {
          ...payload,
          user_id: session.user.id,
        },
      ]);

      if (error) {
        console.error('Error Insert:', error);
        alert(`Gagal menambah: ${error.message}`);
      } else {
        resetForm();
        fetchKajian();
      }
    }
  };

  const handleEdit = (item: KajianItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingId(item.id);
    setTitle(item.title);
    setSpeaker(item.speaker || '');
    setDate(item.date || '');
    setLocation(item.location || '');
    setLatitude(item.latitude ?? null);
    setLongitude(item.longitude ?? null);
    setSummary(item.summary || '');
    setExistingFileUrl(item.media_url || '');
    setFile(null);
    setShowForm(true);
    setDetailKajian(null);
  };

  const handleDelete = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (confirm('Apakah Anda yakin ingin menghapus rekam kajian ini?')) {
      const { error } = await supabase.from('kajian').delete().eq('id', id);
      if (!error) {
        setKajianList((prev) => prev.filter((k) => k.id !== id));
        if (detailKajian?.id === id) setDetailKajian(null);
      }
    }
  };

  const resetForm = () => {
    setTitle('');
    setSpeaker('');
    setDate('');
    setLocation('');
    setLatitude(null);
    setLongitude(null);
    setSummary('');
    setFile(null);
    setExistingFileUrl('');
    setEditingId(null);
    setShowForm(false);
  };

  const isFilterActive =
    search !== '' || selectedSpeaker !== 'Semua' || selectedLocation !== 'Semua' || hasPdfOnly;

  const getVisiblePages = (current: number, total: number) => {
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 3) return [1, 2, 3, 4, 5];
    if (current >= total - 2) return [total - 4, total - 3, total - 2, total - 1, total];
    return [current - 2, current - 1, current, current + 1, current + 2];
  };

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 md:p-8 transition-colors duration-300 pb-28">
      <div className="mx-auto max-w-4xl space-y-6">
        
        {/* Header Navigation */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-xl bg-white dark:bg-slate-900 p-2.5 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <Mic className="text-blue-600 dark:text-blue-400" size={24} />
                Kajianku
              </h1>
            </div>
          </div>

          <button
            onClick={() => {
              resetForm();
              setShowForm(!showForm);
            }}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition"
          >
            {showForm ? <X size={18} /> : <Plus size={18} />}
            <span className="hidden sm:inline">{showForm ? 'Batal' : 'Tambah Kajian'}</span>
          </button>
        </div>

        {/* Form Tambah / Edit Kajian */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-blue-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-md space-y-4 transition-all"
          >
            <h2 className="text-sm font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              {editingId ? '✏️ Edit Rekam Kajian' : '➕ Tambah Kajian Baru'}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Judul Kajian / Tema *</label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Tazkiyatun Nufs & Akhlak"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <ComboboxInput
                label="Penceramah / Ustadz"
                value={speaker}
                onChange={setSpeaker}
                options={availableSpeakers}
                placeholder="Pilih atau ketik Ustadz..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ComboboxInput
                label="Nama / Keterangan Lokasi"
                value={location}
                onChange={setLocation}
                options={availableLocations}
                placeholder="Nama tempat / masjid..."
              />

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Tanggal Kajian</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* PETA PEMILIH LOKASI (GPS + INPUT MANUAL LAT/LNG + KLIK PETA) */}
            <LocationPickerMap
              lat={latitude}
              lng={longitude}
              onChange={(newLat, newLng) => {
                setLatitude(newLat);
                setLongitude(newLng);
              }}
            />

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Upload PDF Materi (Opsional)</label>
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-600 dark:file:bg-blue-950 dark:file:text-blue-400 hover:file:bg-blue-100 cursor-pointer"
              />
              {existingFileUrl && !file && (
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
                  <FileText size={12} /> File PDF terlampir
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Catatan Ringkas Materi</label>
              <textarea
                rows={3}
                placeholder="Poin-poin penting kajian..."
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition disabled:opacity-50"
              >
                <Check size={16} />
                {uploading ? 'Mengunggah...' : editingId ? 'Simpan Perubahan' : 'Tambah'}
              </button>
            </div>
          </form>
        )}

        {/* PETA UTAMA INTERAKTIF */}
        <InteractiveMainMap
          items={filteredKajian}
          onSelectKajian={(item) => setDetailKajian(item)}
        />

        {/* SECTION FILTER & PENCARIAN */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row items-center gap-2">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-3 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Cari judul, penceramah, atau ringkasan..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 pl-10 pr-4 py-2 text-sm text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {isFilterActive && (
              <button
                onClick={handleResetFilter}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 rounded-xl transition border border-rose-200 dark:border-rose-900/50"
              >
                <RotateCcw size={14} />
                <span>Reset Filter</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
            <CustomFilterSelect
              label="Penceramah / Ustadz"
              value={selectedSpeaker}
              onChange={setSelectedSpeaker}
              options={speakersList}
            />
            
            <CustomFilterSelect
              label="Lokasi"
              value={selectedLocation}
              onChange={setSelectedLocation}
              options={locationsList}
            />

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setHasPdfOnly(!hasPdfOnly)}
                className={`w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                  hasPdfOnly
                    ? 'bg-blue-50 dark:bg-blue-950 border-blue-300 dark:border-blue-800 text-blue-600 dark:text-blue-300'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500'
                }`}
              >
                <FileText size={14} />
                <span>Ada Berkas PDF</span>
                {hasPdfOnly && <Check size={14} className="text-blue-600 dark:text-blue-400" />}
              </button>
            </div>
          </div>
        </div>

        {/* Informasi Jumlah Data */}
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
          <span>
            Menampilkan <b>{paginatedKajian.length}</b> dari <b>{filteredKajian.length}</b> kajian
          </span>
          <span>
            Halaman <b>{currentPage}</b> dari <b>{totalPages}</b>
          </span>
        </div>

        {/* LIST CARD REKAM KAJIAN */}
        {loading ? (
          <div className="text-center py-12 text-slate-400">Memuat catatan kajian...</div>
        ) : filteredKajian.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-slate-400">
            {isFilterActive
              ? 'Tidak ada kajian yang sesuai dengan kriteria filter Anda.'
              : 'Belum ada rekam kajian yang tersimpan.'}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {paginatedKajian.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setDetailKajian(item)}
                  className="group cursor-pointer flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:border-blue-500/80 hover:shadow-md transition"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base group-hover:text-blue-600 dark:group-hover:text-blue-400 transition">
                        {item.title}
                      </h3>
                      <span className="text-[11px] text-blue-500 font-medium flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                        <Info size={12} /> Detail
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-slate-500 dark:text-slate-400">
                      {item.speaker && (
                        <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
                          <User size={13} className="text-blue-500" />
                          {item.speaker}
                        </span>
                      )}
                      {item.date && (
                        <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
                          <Calendar size={13} className="text-blue-500" />
                          {item.date}
                        </span>
                      )}
                      {item.location && (
                        <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
                          <MapPin size={13} className="text-emerald-500" />
                          {item.location}
                        </span>
                      )}
                    </div>

                    {item.summary && (
                      <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100 dark:border-slate-800 leading-relaxed line-clamp-3">
                        {item.summary}
                      </p>
                    )}

                    {item.media_url && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPdf({
                            url: item.media_url!,
                            title: item.title,
                          });
                        }}
                        className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800/80 rounded-xl transition"
                      >
                        <Eye size={14} />
                        <span>Pratinjau PDF</span>
                      </button>
                    )}
                  </div>

                  <div className="mt-4 flex justify-end items-center gap-2 border-t border-slate-100 dark:border-slate-800/80 pt-3">
                    <button
                      type="button"
                      onClick={(e) => handleEdit(item, e)}
                      className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                      <Edit3 size={14} />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleDelete(item.id, e)}
                      className="flex items-center gap-1 text-xs font-medium text-red-500 hover:text-red-700 px-2.5 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition"
                    >
                      <Trash2 size={14} />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* NAVIGASI PAGINASI */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between sm:justify-center gap-2 sm:gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="flex items-center justify-center gap-1 px-2 sm:px-3 py-2 h-9 text-xs font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <ChevronLeft size={16} />
                  <span className="hidden sm:inline">Sebelumnya</span>
                </button>

                <div className="flex items-center gap-1 flex-wrap justify-center">
                  {getVisiblePages(currentPage, totalPages).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`h-9 w-9 text-xs font-bold rounded-xl transition ${
                        currentPage === page
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="flex items-center justify-center gap-1 px-2 sm:px-3 py-2 h-9 text-xs font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <span className="hidden sm:inline">Selanjutnya</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* POP-UP DETAIL KAJIAN */}
      {detailKajian && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5">
            
            {/* Header Modal */}
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-md">
                  Detail Kajian
                </span>
                <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mt-1">
                  {detailKajian.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailKajian(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X size={20} />
              </button>
            </div>

            {/* Info Badge */}
            <div className="flex flex-wrap gap-2 text-xs">
              {detailKajian.speaker && (
                <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-3 py-1.5 rounded-xl font-medium">
                  <User size={14} className="text-blue-500" />
                  {detailKajian.speaker}
                </span>
              )}
              {detailKajian.date && (
                <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-3 py-1.5 rounded-xl font-medium">
                  <Calendar size={14} className="text-blue-500" />
                  {detailKajian.date}
                </span>
              )}
              {detailKajian.location && (
                <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-3 py-1.5 rounded-xl font-medium">
                  <MapPin size={14} className="text-emerald-500" />
                  {detailKajian.location}
                </span>
              )}
            </div>

            {/* Catatan Ringkas */}
            {detailKajian.summary && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Ringkasan Materi</h4>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 text-xs md:text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                  {detailKajian.summary}
                </div>
              </div>
            )}

            {/* Footer Modal / Tombol Aksi */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-4">
              <div>
                {detailKajian.media_url && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedPdf({
                        url: detailKajian.media_url!,
                        title: detailKajian.title,
                      })
                    }
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800/80 rounded-xl transition"
                  >
                    <Eye size={14} />
                    <span>Buka File PDF</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => handleEdit(detailKajian, e)}
                  className="flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition"
                >
                  <Edit3 size={14} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => handleDelete(detailKajian.id, e)}
                  className="flex items-center gap-1 px-3 py-2 text-xs font-medium text-red-500 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/40 rounded-xl transition"
                >
                  <Trash2 size={14} />
                  <span>Hapus</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* MODAL PRATINJAU PDF */}
      <PdfModal
        isOpen={!!selectedPdf}
        onClose={() => setSelectedPdf(null)}
        fileUrl={selectedPdf?.url || null}
        title={selectedPdf?.title}
      />
    </main>
  );
}