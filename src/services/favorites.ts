import { supabase } from './supabase';
import { Job } from './scraper';

const USER_ID_KEY = 'jobmatch_user_id';

// Get or create a persistent user ID for this browser
export function getUserId(): string {
    let userId = localStorage.getItem(USER_ID_KEY);
    if (!userId) {
        userId = crypto.randomUUID();
        localStorage.setItem(USER_ID_KEY, userId);
    }
    return userId;
}

export interface FavoriteItem {
    id: string;
    job_data: Job;
    created_at: string;
}

export async function addFavorite(job: Job) {
    const userId = getUserId();
    const { data, error } = await supabase
        .from('favorites')
        .insert([
            { user_id: userId, job_data: job }
        ])
        .select()
        .single();

    if (error) throw error;
    return data;
}

export async function removeFavorite(jobId: string) {
    const userId = getUserId();
    // We need to find the favorite entry that matches the job ID and user ID
    // Since job_data is JSONB, we filter by the job ID inside it
    const { error } = await supabase
        .from('favorites')
        .delete()
        .eq('user_id', userId)
        .eq('job_data->>id', jobId);

    if (error) throw error;
}

export async function getFavorites(): Promise<FavoriteItem[]> {
    const userId = getUserId();
    const { data, error } = await supabase
        .from('favorites')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
}

export async function isFavorite(jobId: string): Promise<boolean> {
    const userId = getUserId();
    const { data, error } = await supabase
        .from('favorites')
        .select('id')
        .eq('user_id', userId)
        .eq('job_data->>id', jobId)
        .maybeSingle();

    if (error) {
        console.error('Error checking favorite:', error);
        return false;
    }

    return !!data;
}
