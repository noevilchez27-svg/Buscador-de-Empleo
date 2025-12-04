import { useState, useEffect } from 'react'
import { CVUpload } from './components/CVUpload'
import { JobCard } from './components/JobCard'
import { searchJobs, Job } from './services/scraper'
import { getFavorites } from './services/favorites'
import { saveJobs } from './services/database'
import { Briefcase, Search, Heart } from 'lucide-react'

function App() {
  const [analysis, setAnalysis] = useState<any>(null)
  const [jobs, setJobs] = useState<Job[]>([])
  const [favorites, setFavorites] = useState<Job[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [activeTab, setActiveTab] = useState<'search' | 'favorites'>('search')

  useEffect(() => {
    loadFavorites()
  }, [activeTab])

  const loadFavorites = async () => {
    try {
      const favs = await getFavorites()
      setFavorites(favs.map(f => f.job_data))
    } catch (error) {
      console.error("Error loading favorites:", error)
    }
  }

  const handleAnalysisComplete = async (result: any) => {
    setAnalysis(result)
    setIsSearching(true)
    setActiveTab('search')

    // Use extracted skills and job titles for search
    // We pass skills array and the first job title as the primary role
    const skills = result.skills || []
    const role = result.job_titles?.[0] || ''
    const level = result.experience_level || ''

    const foundJobs = await searchJobs(skills, role, level)

    setJobs(foundJobs)
    setIsSearching(false)

    // Save jobs to database (Fire and forget)
    saveJobs(foundJobs)
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2 cursor-pointer" onClick={() => setActiveTab('search')}>
            <div className="bg-blue-600 p-2 rounded-lg">
              <Briefcase className="text-white" size={24} />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
              JobMatch AI
            </h1>
          </div>

          <nav className="flex space-x-4">
            <button
              onClick={() => setActiveTab('search')}
              className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'search'
                ? 'bg-blue-50 text-blue-700'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
            >
              <Search size={18} className="mr-2" />
              Búsqueda
            </button>
            <button
              onClick={() => setActiveTab('favorites')}
              className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'favorites'
                ? 'bg-red-50 text-red-700'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
            >
              <Heart size={18} className="mr-2" />
              Favoritos
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'favorites' ? (
          <div>
            <h2 className="text-2xl font-bold mb-6 flex items-center">
              <Heart className="mr-2 text-red-500" />
              Mis Favoritos ({favorites.length})
            </h2>
            {favorites.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {favorites.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
                <Heart size={48} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 text-lg">Aún no tienes ofertas guardadas.</p>
                <button
                  onClick={() => setActiveTab('search')}
                  className="mt-4 text-blue-600 font-medium hover:underline"
                >
                  Explorar ofertas
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            {!analysis ? (
              <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <div className="text-center mb-10 max-w-2xl">
                  <h2 className="text-4xl font-extrabold text-gray-900 mb-4 tracking-tight">
                    Encuentra tu trabajo ideal con <span className="text-blue-600">Inteligencia Artificial</span>
                  </h2>
                  <p className="text-lg text-gray-600">
                    Sube tu CV y deja que nuestro algoritmo analice tus habilidades para encontrar las mejores ofertas en tiempo real.
                  </p>
                </div>
                <CVUpload onAnalysisComplete={handleAnalysisComplete} />
              </div>
            ) : (
              <div className="space-y-8">
                {/* Analysis Result */}
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                  <h2 className="text-xl font-bold mb-4 flex items-center">
                    <Search className="mr-2 text-blue-500" />
                    Perfil Detectado
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Habilidades</h3>
                      <div className="flex flex-wrap gap-2">
                        {analysis.skills?.map((skill: string, i: number) => (
                          <span key={i} className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm font-medium">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Roles Sugeridos</h3>
                      <div className="flex flex-wrap gap-2">
                        {analysis.job_titles?.map((title: string, i: number) => (
                          <span key={i} className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-sm font-medium">
                            {title}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Job Results */}
                <div>
                  <h2 className="text-2xl font-bold mb-6">Ofertas Recomendadas ({jobs.length})</h2>

                  {isSearching ? (
                    <div className="flex justify-center py-12">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                    </div>
                  ) : jobs.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {jobs.map((job) => (
                        <JobCard key={job.id} job={job} />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
                      <p className="text-gray-500 text-lg">No encontramos ofertas exactas en este momento.</p>
                      <button
                        onClick={() => setAnalysis(null)}
                        className="mt-4 text-blue-600 font-medium hover:underline"
                      >
                        Intentar con otro CV
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default App
