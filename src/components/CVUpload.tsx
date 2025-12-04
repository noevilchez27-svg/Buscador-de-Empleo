import React, { useState } from 'react';
import { Upload, FileText, Loader2, CheckCircle } from 'lucide-react';
import { extractTextFromPDF } from '../utils/pdf';
import { analyzeCV } from '../services/gemini';
import { saveAnalysis } from '../services/database';

interface CVUploadProps {
    onAnalysisComplete: (analysis: any) => void;
}

export function CVUpload({ onAnalysisComplete }: CVUploadProps) {
    const [isUploading, setIsUploading] = useState(false);
    const [uploadStatus, setUploadStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        setUploadStatus('processing');

        try {
            // 1. Extract Text
            const text = await extractTextFromPDF(file);

            // 2. Analyze with Gemini
            const analysis = await analyzeCV(text);

            // 3. Save to Database (Fire and forget)
            saveAnalysis(text, analysis);

            setUploadStatus('success');
            onAnalysisComplete(analysis);

        } catch (error) {
            console.error(error);
            setUploadStatus('error');
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="w-full max-w-xl mx-auto p-6 bg-white rounded-xl shadow-lg border border-gray-100">
            <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Sube tu CV</h2>
                <p className="text-gray-500">Analizaremos tu perfil con IA para encontrar las mejores ofertas.</p>
            </div>

            <div className="relative border-2 border-dashed border-gray-300 rounded-lg p-8 hover:border-blue-500 transition-colors cursor-pointer bg-gray-50">
                <input
                    type="file"
                    accept=".pdf"
                    onChange={handleFileUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    disabled={isUploading}
                />

                <div className="flex flex-col items-center justify-center space-y-4">
                    {uploadStatus === 'idle' && (
                        <>
                            <div className="p-4 bg-blue-100 rounded-full text-blue-600">
                                <Upload size={32} />
                            </div>
                            <div className="text-center">
                                <p className="font-medium text-gray-700">Arrastra tu archivo aquí o haz clic</p>
                                <p className="text-sm text-gray-400">Solo archivos PDF (Max 5MB)</p>
                            </div>
                        </>
                    )}

                    {uploadStatus === 'processing' && (
                        <>
                            <Loader2 size={48} className="animate-spin text-blue-600" />
                            <p className="text-gray-600 font-medium">Analizando tu CV con IA...</p>
                        </>
                    )}

                    {uploadStatus === 'success' && (
                        <>
                            <CheckCircle size={48} className="text-green-500" />
                            <p className="text-green-600 font-medium">¡Análisis completado!</p>
                        </>
                    )}

                    {uploadStatus === 'error' && (
                        <>
                            <div className="p-4 bg-red-100 rounded-full text-red-600">
                                <FileText size={32} />
                            </div>
                            <p className="text-red-600 font-medium">Error al procesar el archivo. Intenta de nuevo.</p>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
