'use client';

import { X, ExternalLink, Download, FileText } from 'lucide-react';

interface PdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileUrl: string | null;
  title?: string;
}

export default function PdfModal({ isOpen, onClose, fileUrl, title }: PdfModalProps) {
  if (!isOpen || !fileUrl) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-2 sm:p-4 transition-opacity">
      <div className="relative flex flex-col w-full max-w-5xl h-[90vh] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
        
        {/* Header Modal */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-2.5 overflow-hidden pr-4">
            <div className="p-2 bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-xl">
              <FileText size={20} />
            </div>
            <div className="overflow-hidden">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                {title || 'Dokumen PDF'}
              </h3>
              <p className="text-xs text-slate-400">Pratinjau Dokumen</p>
            </div>
          </div>

          {/* Tombol Aksi Top-Right */}
          <div className="flex items-center gap-2">
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition"
              title="Buka di Tab Baru"
            >
              <ExternalLink size={14} />
              <span className="hidden sm:inline">Tab Baru</span>
            </a>

            <a
              href={fileUrl}
              download
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-sm"
              title="Unduh Berkas"
            >
              <Download size={14} />
              <span className="hidden sm:inline">Unduh</span>
            </a>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition ml-1"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Frame Tampilan PDF */}
        <div className="flex-1 w-full h-full bg-slate-100 dark:bg-slate-950">
          <iframe
            src={`${fileUrl}#toolbar=1`}
            className="w-full h-full border-none"
            title={title || 'PDF Viewer'}
          />
        </div>
      </div>
    </div>
  );
}