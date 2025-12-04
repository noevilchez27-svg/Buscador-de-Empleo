
export interface Job {
    id: string;
    title: string;
    company: string;
    location: string;
    description: string;
    url: string;
    source: string;
    date: string;
    tags: string[];
}

// Proxy CORS para Jobsora
const CORS_PROXY = 'https://api.allorigins.win/raw?url=';

async function fetchWithProxy(url: string): Promise<string> {
    try {
        const response = await fetch(CORS_PROXY + encodeURIComponent(url));
        return await response.text();
    } catch (error) {
        console.error(`Error fetching ${url}:`, error);
        throw error;
    }
}

async function searchRemoteOk(keywords: string[]): Promise<Job[]> {
    try {
        const tag = keywords.length > 0 ? keywords[0].toLowerCase().replace(' ', '-') : '';
        const url = tag ? `https://remoteok.com/api?tag=${tag}` : 'https://remoteok.com/api';

        const response = await fetch(url);
        const data = await response.json();
        const jobs = data.slice(1);

        const filteredJobs = jobs.filter((job: any) => {
            const searchText = (job.title + ' ' + job.description + ' ' + job.tags.join(' ')).toLowerCase();
            return keywords.some(keyword => searchText.includes(keyword.toLowerCase()));
        });

        return filteredJobs.slice(0, 30).map((job: any) => ({
            id: `remoteok-${job.id}`,
            title: job.position,
            company: job.company,
            location: job.location,
            description: job.description,
            url: job.url,
            source: 'RemoteOK',
            date: job.date,
            tags: job.tags
        }));
    } catch (error) {
        console.error("Error fetching from RemoteOK:", error);
        return [];
    }
}

async function searchJobsora(keywords: string[]): Promise<Job[]> {
    try {
        const searchQuery = keywords.join(' ');
        const url = `https://pe.jobsora.com/empleos-${encodeURIComponent(searchQuery.toLowerCase())}`;

        const html = await fetchWithProxy(url);
        const jobs: Job[] = [];
        const seenUrls = new Set<string>();

        // Buscar enlaces de ofertas
        const linkMatches = html.match(/href="https:\/\/pe\.jobsora\.com\/oferta-\d+[^"]*"/g);

        if (linkMatches) {
            for (const linkMatch of linkMatches) {
                if (jobs.length >= 20) break;

                const jobUrl = linkMatch.replace('href="', '').replace('"', '');

                if (!seenUrls.has(jobUrl)) {
                    seenUrls.add(jobUrl);

                    // Intentar extraer el título cerca del enlace
                    const urlIndex = html.indexOf(jobUrl);
                    const snippet = html.substring(urlIndex - 200, urlIndex + 200);
                    const titleMatch = snippet.match(/>([^<]{10,100})</);
                    const title = titleMatch ? titleMatch[1].trim() : 'Empleo en Perú';

                    jobs.push({
                        id: `jobsora-${Date.now()}-${jobs.length}`,
                        title: title,
                        company: 'Ver en Jobsora',
                        location: 'Perú',
                        description: title,
                        url: jobUrl,
                        source: 'Jobsora',
                        date: new Date().toISOString(),
                        tags: keywords
                    });
                }
            }
        }

        return jobs;
    } catch (error) {
        console.error("Error fetching from Jobsora:", error);
        return [];
    }
}

export async function searchJobs(skills: string[], role?: string, level?: string): Promise<Job[]> {
    // Buscar solo en las 2 fuentes que funcionan
    const jobsoraPromise = searchJobsora(skills);
    const remoteOkPromise = searchRemoteOk(skills);

    const [jobsoraJobs, remoteOkJobs] = await Promise.all([
        jobsoraPromise,
        remoteOkPromise
    ]);

    // LOG: Ver cuántos empleos retornó cada fuente
    console.log('📊 RESULTADOS POR FUENTE:');
    console.log(`  📋 Jobsora (Perú): ${jobsoraJobs.length} empleos`);
    console.log(`  🌍 RemoteOK: ${remoteOkJobs.length} empleos`);
    console.log(`  📦 TOTAL: ${jobsoraJobs.length + remoteOkJobs.length} empleos`);

    // Combinar resultados priorizando Jobsora (empleos peruanos)
    let allJobs = [
        ...jobsoraJobs,      // 1ra prioridad: Empleos de Perú
        ...remoteOkJobs      // 2da prioridad: Empleos remotos
    ];

    // Deduplicate by URL
    const seenUrls = new Set();
    allJobs = allJobs.filter(job => {
        if (seenUrls.has(job.url)) return false;
        seenUrls.add(job.url);
        return true;
    });

    // Filtrado por skills
    if (skills.length > 0) {
        allJobs = allJobs.filter(job => {
            const text = (job.title + ' ' + job.description + ' ' + job.tags.join(' ')).toLowerCase();
            const primarySkills = skills.slice(0, 3);
            const hasPrimarySkill = primarySkills.some(skill => text.includes(skill.toLowerCase()));

            if (!hasPrimarySkill) return false;

            let matchCount = 0;
            skills.forEach(skill => {
                if (text.includes(skill.toLowerCase())) matchCount++;
            });

            const threshold = Math.max(1, Math.floor(skills.length * 0.2));
            return matchCount >= threshold;
        });
    }

    // Priorizar empleos de Perú
    allJobs.sort((a, b) => {
        const aLoc = a.location.toLowerCase();
        const bLoc = b.location.toLowerCase();
        const aIsPeru = aLoc.includes('peru') || aLoc.includes('perú') || aLoc.includes('lima');
        const bIsPeru = bLoc.includes('peru') || bLoc.includes('perú') || bLoc.includes('lima');

        if (aIsPeru && !bIsPeru) return -1;
        if (!aIsPeru && bIsPeru) return 1;
        return 0;
    });

    return allJobs;
}
