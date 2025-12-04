import { useState, useEffect } from 'react';
import { MapPin, Building2, Calendar, ExternalLink, Heart } from 'lucide-react';
import { Job } from '../services/scraper';
import { addFavorite, removeFavorite, isFavorite } from '../services/favorites';

interface JobCardProps {
    job: Job;
}

export function JobCard({ job }: JobCardProps) {
    const [favorited, setFavorited] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        checkFavoriteStatus();
    }, [job.id]);

    const checkFavoriteStatus = async () => {
        const status = await isFavorite(job.id);
        setFavorited(status);
    };

    const toggleFavorite = async () => {
        setLoading(true);
        try {
            if (favorited) {
                await removeFavorite(job.id);
                setFavorited(false);
            } else {
                await addFavorite(job);
                setFavorited(true);
            }
        } catch (error) {
            console.error('Error toggling favorite:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-5 border border-gray-100 flex flex-col h-full relative group">
            <button
                onClick={toggleFavorite}
                disabled={loading}
                className={`absolute top-4 right-4 p-2 rounded-full transition-colors ${favorited ? 'bg-red-50 text-red-500' : 'bg-gray-100 text-gray-400 hover:text-red-500 hover:bg-red-50'
                    }`}
                title={favorited ? "Quitar de favoritos" : "Guardar en favoritos"}
            >
                <Heart size={20} fill={favorited ? "currentColor" : "none"} />
            </button>

            <div className="flex justify-between items-start mb-3 pr-10">
                <div>
                    <h3 className="text-lg font-bold text-gray-900 line-clamp-2">{job.title}</h3>
                    <div className="flex items-center text-gray-600 mt-1">
                        <Building2 size={16} className="mr-1" />
                        <span className="text-sm font-medium">{job.company}</span>
                    </div>
                </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-3">
                {job.source === 'RemoteOK' && (
                    <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full font-medium">
                        RemoteOK
                    </span>
                )}
                {job.source === 'The Muse' && (
                    <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full font-medium">
                        The Muse
                    </span>
                )}
            </div>

            <div className="flex items-center text-gray-500 text-sm mb-4 space-x-4">
                <div className="flex items-center">
                    <MapPin size={14} className="mr-1" />
                    <span>{job.location}</span>
                </div>
                <div className="flex items-center">
                    <Calendar size={14} className="mr-1" />
                    <span>{new Date(job.date).toLocaleDateString()}</span>
                </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
                {job.tags.slice(0, 3).map((tag, index) => (
                    <span key={index} className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded">
                        {tag}
                    </span>
                ))}
            </div>

            <div className="mt-auto pt-4 border-t border-gray-100">
                <a
                    href={job.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                >
                    Aplicar ahora
                    <ExternalLink size={16} className="ml-2" />
                </a>
            </div>
        </div>
    );
}
