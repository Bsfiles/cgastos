
import React, { useState, useCallback, useRef, useMemo } from 'react';
import { UploadIcon, FileIcon, TrashIcon, FolderIcon, ChevronLeftIcon, PlusIcon, XIcon, DownloadIcon, ZoomInIcon, ZoomOutIcon } from '../components/icons/Icons';
import type { UploadedFile } from '../types';

type SubfolderType = 'Entrada' | 'Saída';

const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

interface SettingsPageProps {
    files: UploadedFile[];
    addFile: (file: Omit<UploadedFile, 'id' | 'url' | 'storage_path'>, fileToUpload: File) => Promise<void>;
    deleteFile: (fileId: string) => Promise<void>;
}

const FileViewerModal: React.FC<{ file: UploadedFile; onClose: () => void }> = ({ file, onClose }) => {
    const [zoom, setZoom] = useState(1);
    const isImage = file.type.startsWith('image/') || /\.(jpg|jpeg|png|gif)$/i.test(file.name);
    
    const handleDownload = () => {
        const link = document.createElement('a');
        link.href = file.url;
        link.download = file.name;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-tech-card rounded-lg shadow-xl w-full max-w-4xl max-h-full flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-4 border-b border-gray-700">
                    <div className="truncate">
                        <h3 className="text-lg font-semibold text-white truncate">{file.name}</h3>
                        <p className="text-sm text-gray-400">Enviado em: {new Date(file.date).toLocaleDateString('pt-BR')}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                         {isImage && (
                            <>
                                <button onClick={() => setZoom(z => z + 0.1)} className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-700 transition-colors"><ZoomInIcon className="w-5 h-5"/></button>
                                <button onClick={() => setZoom(z => Math.max(0.2, z - 0.1))} className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-700 transition-colors"><ZoomOutIcon className="w-5 h-5"/></button>
                            </>
                        )}
                        <button onClick={handleDownload} className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-700 transition-colors"><DownloadIcon className="w-5 h-5"/></button>
                        <button onClick={onClose} className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-700 transition-colors"><XIcon className="w-6 h-6" /></button>
                    </div>
                </div>
                <div className="flex-grow p-4 overflow-auto flex justify-center items-center">
                    {isImage ? (
                        <img src={file.url} alt={file.name} className="max-w-full max-h-full object-contain transition-transform duration-200" style={{ transform: `scale(${zoom})` }}/>
                    ) : (
                        <object data={file.url} type={file.type} className="w-full h-full">
                            <p className="text-center text-red-400">Seu navegador não suporta a visualização deste arquivo. <a href={file.url} download={file.name} className="text-tech-cyan hover:underline">Clique aqui para baixar</a>.</p>
                        </object>
                    )}
                </div>
            </div>
        </div>
    );
};

const ConfirmationModal: React.FC<{ onConfirm: () => void; onCancel: () => void; fileName: string; }> = ({ onConfirm, onCancel, fileName }) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex justify-center items-center p-4 animate-fade-in">
            <div className="bg-tech-card rounded-lg shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
                <h3 className="text-xl font-semibold text-white mb-4">Confirmar Exclusão</h3>
                <p className="text-gray-300 mb-6">
                    Tem certeza que deseja excluir o comprovante <span className="font-bold text-white break-all">{fileName}</span>? Esta ação não pode ser desfeita.
                </p>
                <div className="flex justify-end space-x-4">
                    <button onClick={onCancel} className="px-4 py-2 text-sm font-semibold rounded-md bg-gray-600 hover:bg-gray-500 text-white transition-colors">
                        Cancelar
                    </button>
                    <button onClick={onConfirm} className="px-4 py-2 text-sm font-semibold rounded-md bg-red-600 hover:bg-red-500 text-white transition-colors">
                        Confirmar exclusão
                    </button>
                </div>
            </div>
        </div>
    );
};

const SuccessNotification: React.FC = () => {
    return (
        <div className="fixed bottom-5 right-5 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg animate-fade-in">
            Comprovante excluído com sucesso!
        </div>
    )
}

const SettingsPage: React.FC<SettingsPageProps> = ({ files, addFile, deleteFile }) => {
    const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
    const [selectedSubfolder, setSelectedSubfolder] = useState<SubfolderType | null>(null);
    const [dragActive, setDragActive] = useState(false);
    const [viewingFile, setViewingFile] = useState<UploadedFile | null>(null);
    const [fileToDelete, setFileToDelete] = useState<UploadedFile | null>(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const getFolderPath = useCallback(() => {
        if (!selectedMonth || !selectedSubfolder) return '';
        return `${selectedMonth}/${selectedSubfolder}`;
    }, [selectedMonth, selectedSubfolder]);
    
    const currentFiles = useMemo(() => {
        const path = getFolderPath();
        if (!path) return [];
        return files.filter(f => f.path === path).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [files, getFolderPath]);

    const handleFileUpload = useCallback(async (newFiles: FileList) => {
        if (!selectedMonth || !selectedSubfolder) return;
        
        const path = getFolderPath();
        const filesArray = Array.from(newFiles);

        for (const file of filesArray) {
            await addFile({
                name: file.name,
                size: file.size,
                type: file.type,
                date: new Date().toISOString(),
                path: path,
            }, file);
        }
    }, [selectedMonth, selectedSubfolder, getFolderPath, addFile]);
    
    const handleDrag = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); if (e.type === "dragenter" || e.type === "dragover") setDragActive(true); else if (e.type === "dragleave") setDragActive(false); };
    const handleDrop = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setDragActive(false); if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files); };
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => { e.preventDefault(); if (e.target.files?.[0]) handleFileUpload(e.target.files); };
    const onAddVoucherClick = () => inputRef.current?.click();
    
    const openDeleteConfirm = (file: UploadedFile) => { setFileToDelete(file); setShowDeleteConfirm(true); };
    const handleCancelDelete = () => { setShowDeleteConfirm(false); setFileToDelete(null); };

    const handleConfirmDelete = async () => {
        if (!fileToDelete) return;

        await deleteFile(fileToDelete.id);
        
        setShowDeleteConfirm(false);
        setFileToDelete(null);
        setShowDeleteSuccess(true);
        setTimeout(() => setShowDeleteSuccess(false), 3000);
    };

    const formatBytes = (bytes: number, decimals = 2) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    };
    const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
    
    const renderContent = () => {
        if (selectedMonth && selectedSubfolder) {
            return (
                 <div className="animate-fade-in">
                    <button onClick={() => setSelectedSubfolder(null)} className="flex items-center text-tech-cyan hover:text-tech-cyan-hover mb-6 font-semibold">
                        <ChevronLeftIcon className="w-5 h-5 mr-2" />
                        Voltar para {selectedMonth}
                    </button>
                    <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                        <h2 className="text-3xl font-bold text-white">Comprovantes de {selectedSubfolder} - {selectedMonth}</h2>
                        <button onClick={onAddVoucherClick} className="inline-flex items-center justify-center font-semibold rounded-md transition-colors duration-150 bg-tech-cyan text-black hover:bg-tech-cyan-hover px-4 py-2 text-sm">
                             <PlusIcon className="w-5 h-5 mr-2" />
                            Adicionar Comprovante
                        </button>
                    </div>
                    <form onDragEnter={handleDrag} onSubmit={(e) => e.preventDefault()} className="relative mb-8">
                        <label htmlFor="file-upload" className={`flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${dragActive ? "border-tech-cyan bg-tech-card" : "border-gray-600 hover:border-gray-500 bg-tech-card/50"}`}>
                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <UploadIcon className="w-10 h-10 mb-3 text-gray-400" />
                                <p className="mb-2 text-sm text-gray-400"><span className="font-semibold text-tech-cyan">Clique para carregar</span> ou arraste e solte</p>
                                <p className="text-xs text-gray-400">PDF, JPG, PNG (MAX. 10MB)</p>
                            </div>
                            <input ref={inputRef} id="file-upload" type="file" className="hidden" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileChange} />
                        </label>
                        {dragActive && <div className="absolute w-full h-full top-0 left-0" onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}></div>}
                    </form>
                    <div>
                        {currentFiles.length > 0 ? (
                            <ul className="space-y-3">
                                {currentFiles.map((file) => (
                                    <li key={file.id} className="bg-tech-card p-4 rounded-lg flex items-center justify-between border border-gray-700 hover:border-tech-cyan transition-colors cursor-pointer animate-fade-in" onClick={() => setViewingFile(file)}>
                                        <div className="flex items-center truncate min-w-0">
                                            <FileIcon className="w-8 h-8 text-tech-cyan flex-shrink-0 mr-4" />
                                            <div className="truncate">
                                                <span className="text-md font-medium text-white truncate block">{file.name}</span>
                                                <span className="text-sm text-gray-400">{formatBytes(file.size)} - {formatDate(file.date)}</span>
                                            </div>
                                        </div>
                                        <button onClick={(e) => { e.stopPropagation(); openDeleteConfirm(file); }} className="text-gray-500 hover:text-red-500 p-2 rounded-full flex-shrink-0 ml-4 transition-colors">
                                            <TrashIcon className="w-5 h-5" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="text-center py-12 border-2 border-dashed border-gray-700 rounded-lg">
                                <FileIcon className="mx-auto h-12 w-12 text-gray-600" />
                                <p className="mt-4 text-md text-center text-gray-500">Nenhum comprovante anexado em {selectedSubfolder}.</p>
                            </div>
                        )}
                    </div>
                </div>
            )
        }
        
        if (selectedMonth) {
            return (
                <div className="animate-fade-in">
                    <button onClick={() => setSelectedMonth(null)} className="flex items-center text-tech-cyan hover:text-tech-cyan-hover mb-6 font-semibold">
                        <ChevronLeftIcon className="w-5 h-5 mr-2" />
                        Voltar para os meses
                    </button>
                    <h2 className="text-3xl font-bold text-white mb-6">Comprovantes de {selectedMonth}</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <button onClick={() => setSelectedSubfolder('Entrada')} className="bg-tech-card hover:bg-tech-card-hover p-6 rounded-lg shadow-lg text-left transition-all duration-200 transform hover:-translate-y-1 border-l-4 border-green-500">
                            <FolderIcon className="w-12 h-12 text-green-500 mb-4" />
                            <h3 className="text-xl font-semibold text-white">Entrada</h3>
                            <p className="text-gray-400">Comprovantes de receitas</p>
                        </button>
                         <button onClick={() => setSelectedSubfolder('Saída')} className="bg-tech-card hover:bg-tech-card-hover p-6 rounded-lg shadow-lg text-left transition-all duration-200 transform hover:-translate-y-1 border-l-4 border-red-500">
                            <FolderIcon className="w-12 h-12 text-red-500 mb-4" />
                            <h3 className="text-xl font-semibold text-white">Saída</h3>
                            <p className="text-gray-400">Comprovantes de despesas</p>
                        </button>
                    </div>
                </div>
            );
        }
        return (
            <div className="animate-fade-in">
                <h2 className="text-3xl font-bold text-white mb-6">Comprovantes</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {months.map(month => (
                        <button key={month} onClick={() => setSelectedMonth(month)} className="bg-tech-card hover:bg-tech-card-hover p-6 rounded-lg shadow-lg text-left transition-all duration-200 transform hover:-translate-y-1">
                            <FolderIcon className="w-12 h-12 text-tech-cyan mb-4" />
                            <h3 className="text-xl font-semibold text-white">{month}</h3>
                            <p className="text-gray-400">Abrir pasta</p>
                        </button>
                    ))}
                </div>
            </div>
        )
    };

    return (
        <div className="bg-tech-dark text-gray-200 -m-4 sm:-m-6 lg:-m-8 p-4 sm:p-6 lg:p-8 min-h-full transition-all duration-300">
            {renderContent()}
            {viewingFile && <FileViewerModal file={viewingFile} onClose={() => setViewingFile(null)} />}
            {showDeleteConfirm && fileToDelete && (
                <ConfirmationModal 
                    fileName={fileToDelete.name}
                    onConfirm={handleConfirmDelete}
                    onCancel={handleCancelDelete}
                />
            )}
            {showDeleteSuccess && <SuccessNotification />}
        </div>
    );
};

export default SettingsPage;
