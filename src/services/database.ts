import { supabase } from './supabase';
// import { getEmbedding } from './gemini'; // Disabled due to API quota limits
import { getUserId } from './favorites';
import { Job } from './scraper';

export async function saveAnalysis(text: string, analysis: any) {
    const userId = getUserId();
    let embedding = null;

    try {
        // Generate embedding for the CV text to enable semantic search later
        // DISABLED: Gemini embedding API has quota limits, skipping for now
        // try {
        //     embedding = await getEmbedding(text);
        // } catch (embError) {
        //     console.warn('Embedding generation failed, saving analysis without embedding:', embError);
        //     // Continue without embedding
        // }

        const { error } = await supabase
            .from('cv_analysis')
            .insert({
                user_id: userId,
                raw_text: text,
                skills: analysis.skills,
                experience: {
                    level: analysis.experience_level,
                    titles: analysis.job_titles,
                    locations: analysis.preferred_locations,
                    summary: analysis.summary
                },
                embedding: embedding
            });

        if (error) {
            console.error('Error saving analysis:', error);
            // Don't throw, just log. We don't want to block the UI.
        }
    } catch (error) {
        console.error('Error in saveAnalysis:', error);
    }
}

export async function saveJobs(jobs: Job[]) {
    if (jobs.length === 0) return;

    try {
        // Prepare jobs for insertion
        // We map our Job interface to the DB schema
        const jobsData = jobs.map(job => ({
            title: job.title,
            company: job.company,
            location: job.location,
            description: job.description,
            url: job.url,
            source: job.source,
            external_id: job.id,
            // We could generate embeddings for jobs here too, but it might be too many requests.
            // Let's skip job embeddings for now to save API quota/time.
            embedding: null
        }));

        // Upsert jobs based on external_id to avoid duplicates
        const { error } = await supabase
            .from('jobs')
            .upsert(jobsData, { onConflict: 'external_id' });

        if (error) {
            console.error('Error saving jobs:', error);
        }
    } catch (error) {
        console.error('Error in saveJobs:', error);
    }
}
