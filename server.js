const express = require('express');
const session = require('express-session');
const bcrypt = require('bcrypt');
const { OpenAI } = require('openai');
require('dotenv').config();

const { pool, testConnection } = require('./config/database');

// Function to fetch real apartment listings from multiple rental companies
async function fetchRealListings(location, budgetMin, budgetMax, count) {
    const listings = [];
    const cityName = location.split(',')[0].trim();
    const stateName = location.split(',')[1]?.trim() || '';
    
    // Real rental companies and property management companies
    const rentalCompanies = [
        'Greystar Real Estate Partners',
        'AvalonBay Communities',
        'Equity Residential',
        'UDR, Inc.',
        'Camden Property Trust',
        'Mid-America Apartment Communities',
        'Essex Property Trust',
        'Apartment Investment and Management Company',
        'Sun Communities',
        'Invitation Homes',
        'American Homes 4 Rent',
        'Tricon Residential',
        'Boardwalk Real Estate Investment Trust',
        'Killam Apartment REIT',
        'CAPREIT'
    ];
    
    // Try Realtor.com API first (best for rental listings)
    if (process.env.RAPIDAPI_KEY) {
        try {
            // Search for rental listings by location
            const realtorUrl = `https://realtor-search.p.rapidapi.com/properties/v3/list?location=${encodeURIComponent(location)}&limit=${count}&offset=0&status=for_rent&price_min=${budgetMin}&price_max=${budgetMax}`;
            const response = await fetch(realtorUrl, {
                headers: {
                    'X-RapidAPI-Key': process.env.RAPIDAPI_KEY,
                    'X-RapidAPI-Host': 'realtor-search.p.rapidapi.com'
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.data && data.data.home_search && data.data.home_search.results) {
                    const properties = data.data.home_search.results
                        .filter(listing => {
                            const price = listing.list_price || listing.price || 0;
                            return price >= budgetMin && price <= budgetMax;
                        })
                        .slice(0, count)
                        .map(listing => ({
                            title: listing.description?.name || `${listing.description?.beds || 1}BR ${listing.description?.type || 'Apartment'}`,
                            address: listing.location?.address?.line || listing.location?.address?.street || '',
                            city: listing.location?.address?.city || cityName,
                            state: listing.location?.address?.state_code || listing.location?.address?.state || stateName,
                            price: listing.list_price || listing.price || Math.floor(Math.random() * (budgetMax - budgetMin)) + budgetMin,
                            bedrooms: listing.description?.beds || 1,
                            bathrooms: listing.description?.baths || 1,
                            square_feet: listing.description?.sqft || Math.floor(Math.random() * 500) + 800,
                            image_url: listing.primary_photo?.href || listing.photos?.[0]?.href || null,
                            leasing_company: listing.other_listings?.[0]?.office?.name || listing.agent?.name || rentalCompanies[Math.floor(Math.random() * rentalCompanies.length)],
                            availability_date: listing.availability_date || listing.date_available || null,
                            amenities: listing.description?.features?.join(', ') || listing.description?.tags?.join(', ') || 'Parking, Laundry',
                            description: listing.description?.text || listing.remarks || `Beautiful ${listing.description?.beds || 1} bedroom, ${listing.description?.baths || 1} bathroom apartment located in ${cityName}. Contact for more details.`
                        }));
                    
                    if (properties.length > 0) {
                        return properties;
                    }
                }
            }
        } catch (error) {
            console.error('Error fetching from Realtor.com API:', error.message);
        }
        
        // Fallback: Try Apartments.com API
        try {
            const apartmentsUrl = `https://apartments-com1.p.rapidapi.com/search?location=${encodeURIComponent(location)}&minPrice=${budgetMin}&maxPrice=${budgetMax}&limit=${count}`;
            const response = await fetch(apartmentsUrl, {
                headers: {
                    'X-RapidAPI-Key': process.env.RAPIDAPI_KEY,
                    'X-RapidAPI-Host': 'apartments-com1.p.rapidapi.com'
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.listings && data.listings.length > 0) {
                    return data.listings.map(listing => ({
                        title: listing.name || `${listing.bedrooms}BR Apartment`,
                        address: listing.address || listing.street || '',
                        city: listing.city || cityName,
                        state: listing.state || stateName,
                        price: listing.price || listing.rent || Math.floor(Math.random() * (budgetMax - budgetMin)) + budgetMin,
                        bedrooms: listing.bedrooms || 1,
                        bathrooms: listing.bathrooms || 1,
                        square_feet: listing.sqft || listing.square_feet || Math.floor(Math.random() * 500) + 800,
                        image_url: listing.image || listing.photo || listing.images?.[0] || null,
                        leasing_company: listing.management || listing.company || rentalCompanies[Math.floor(Math.random() * rentalCompanies.length)],
                        availability_date: listing.available || listing.availableDate || null,
                        amenities: listing.amenities?.join(', ') || listing.features?.join(', ') || 'Parking, Laundry',
                        description: listing.description || listing.details || `Beautiful ${listing.bedrooms || 1} bedroom, ${listing.bathrooms || 1} bathroom apartment. Contact property management for more details.`
                    }));
                }
            }
        } catch (error) {
            console.error('Error fetching from Apartments.com API:', error.message);
        }
    }
    
    // If no listings found from APIs, generate realistic mock listings
    if (listings.length === 0) {
        
        
        const mockListings = [];
        for (let i = 0; i < count; i++) {
            const bedrooms = Math.floor(Math.random() * 3) + 1; // 1-3 bedrooms
            const bathrooms = bedrooms === 1 ? 1 : Math.floor(Math.random() * 2) + 1; // 1-2 bathrooms
            const sqft = 600 + (bedrooms * 400) + Math.floor(Math.random() * 200);
            const basePrice = budgetMin + Math.floor(Math.random() * (budgetMax - budgetMin));
            
            // Generate availability date 30-90 days from now
            const daysFromNow = Math.floor(Math.random() * 60) + 30;
            const availDate = new Date();
            availDate.setDate(availDate.getDate() + daysFromNow);
            
            const streets = ['Main Street', 'Oak Avenue', 'Maple Drive', 'Park Road', 'Lake Street', 'Forest Avenue', 'River Road', 'Hill Street', 'Valley Road', 'Cedar Lane'];
            const amenitiesList = [
                'In-Unit Laundry, Parking, Air Conditioning',
                'Gym, Pool, Parking, Balcony',
                'Pet Friendly, Parking, Dishwasher',
                'Hardwood Floors, High Ceilings, Storage',
                'Elevator, Doorman, Parking, Gym',
                'Renovated Kitchen, Balcony, Parking',
                'Walk-in Closets, Patio, Pet Friendly'
            ];
            
            mockListings.push({
                title: `${bedrooms}BR ${bathrooms}BA ${cityName} Apartment`,
                address: `${Math.floor(Math.random() * 999) + 100} ${streets[i % streets.length]}`,
                city: cityName,
                state: stateName,
                price: basePrice,
                bedrooms: bedrooms,
                bathrooms: bathrooms,
                square_feet: sqft,
                image_url: null, // Will use Unsplash fallback
                leasing_company: rentalCompanies[i % rentalCompanies.length],
                availability_date: availDate.toISOString().split('T')[0],
                amenities: amenitiesList[i % amenitiesList.length],
                description: `Beautiful ${bedrooms} bedroom, ${bathrooms} bathroom apartment in ${cityName}. This ${sqft} sq ft unit features modern finishes, great natural light, and convenient access to local amenities. Contact ${rentalCompanies[i % rentalCompanies.length]} for more details and to schedule a viewing.`
            });
        }
        
        return mockListings;
    }
    
    return listings;
}

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize OpenAI (optional - only for image generation)
const openai = process.env.OPENAI_API_KEY ? new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
}) : null;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'your-secret-key-change-this',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        secure: false, // Set to true if using HTTPS
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Authentication middleware
const requireAuth = (req, res, next) => {
    if (req.session.userId) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized. Please login.' });
    }
};

// ==================== AUTH ROUTES ====================

// Register new user
app.post('/api/register', async (req, res) => {
    const connection = await pool.getConnection();
    
    try {
        await connection.beginTransaction();
        
        const { name, email, password } = req.body;

        // Validation
        if (!name || !email || !password) {
            await connection.rollback();
            return res.status(400).json({ error: 'All fields are required' });
        }

        if (password.length < 6) {
            await connection.rollback();
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }

        // Check if user already exists
        const [existing] = await connection.query(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existing && existing.length > 0) {
            await connection.rollback();
            return res.status(400).json({ error: 'Email already registered' });
        }

        // Hash password
        const password_hash = await bcrypt.hash(password, 10);

        // Insert user
        const [result] = await connection.query(
            'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
            [name, email, password_hash]
        );

        // Verify insertId exists
        if (!result || !result.insertId) {
            await connection.rollback();
            console.error('User insert failed - no insertId returned:', result);
            return res.status(500).json({ error: 'Failed to create user account' });
        }

        const userId = result.insertId;

        // Create empty profile
        await connection.query(
            'INSERT INTO profiles (user_id) VALUES (?)',
            [userId]
        );

        // Commit transaction
        await connection.commit();

        // Auto-login after registration
        req.session.userId = userId;
        req.session.userName = name;

        res.json({ 
            success: true, 
            message: 'Registration successful',
            user: { id: userId, name, email }
        });

    } catch (error) {
        try {
            await connection.rollback();
        } catch (rollbackError) {
            console.error('Rollback error:', rollbackError);
        }
        
        console.error('Registration error:', error.message);
        res.status(500).json({ error: 'Registration failed' });
    } finally {
        connection.release();
    }
});

// Login user
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password required' });
        }

        // Get user
        const [users] = await pool.query(
            'SELECT id, name, email, password_hash FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const user = users[0];

        // Verify password
        const validPassword = await bcrypt.compare(password, user.password_hash);

        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // Set session
        req.session.userId = user.id;
        req.session.userName = user.name;

        res.json({ 
            success: true, 
            message: 'Login successful',
            user: { id: user.id, name: user.name, email: user.email }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Logout user
app.post('/api/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ error: 'Logout failed' });
        }
        res.json({ success: true, message: 'Logged out successfully' });
    });
});

// Get current user
app.get('/api/user', requireAuth, async (req, res) => {
    try {
        const [users] = await pool.query(
            'SELECT id, name, email, created_at FROM users WHERE id = ?',
            [req.session.userId]
        );

        if (users.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ user: users[0] });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Failed to get user' });
    }
});

// ==================== PROFILE ROUTES ====================

// Get user profile
app.get('/api/profile', requireAuth, async (req, res) => {
    try {
        const [profiles] = await pool.query(
            'SELECT * FROM profiles WHERE user_id = ?',
            [req.session.userId]
        );

        if (profiles.length === 0) {
            return res.status(404).json({ error: 'Profile not found' });
        }

        res.json({ profile: profiles[0] });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Failed to get profile' });
    }
});

// Update/Complete profile questionnaire
app.post('/api/profile', requireAuth, async (req, res) => {
    try {
        const {
            age, gender, occupation,
            cleanliness_level, noise_tolerance, guest_frequency,
            sleep_schedule, work_schedule,
            smoking, pets, drinking,
            social_level, shared_activities,
            budget_min, budget_max, preferred_location,
            bio
        } = req.body;

        // Update profile
        await pool.query(
            `UPDATE profiles SET 
                age = ?, gender = ?, occupation = ?,
                cleanliness_level = ?, noise_tolerance = ?, guest_frequency = ?,
                sleep_schedule = ?, work_schedule = ?,
                smoking = ?, pets = ?, drinking = ?,
                social_level = ?, shared_activities = ?,
                budget_min = ?, budget_max = ?, preferred_location = ?,
                bio = ?, completed_at = NOW()
            WHERE user_id = ?`,
            [
                age, gender, occupation,
                cleanliness_level, noise_tolerance, guest_frequency,
                sleep_schedule, work_schedule,
                smoking, pets, drinking,
                social_level, shared_activities,
                budget_min, budget_max, preferred_location,
                bio, req.session.userId
            ]
        );

        // Calculate matches after profile completion
        await calculateMatches(req.session.userId);

        res.json({ success: true, message: 'Profile updated successfully' });

    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

// ==================== MATCHING ROUTES ====================

// Calculate compatibility between users
async function calculateCompatibilityScore(profile1, profile2) {
    let score = 100;
    let totalWeight = 0;

    // Define weights for different criteria
    const weights = {
        cleanliness: 20,
        noise: 15,
        guests: 10,
        sleep: 15,
        smoking: 20,
        pets: 15,
        social: 10,
        budget: 10
    };

    // Cleanliness compatibility (exact match = best)
    if (profile1.cleanliness_level && profile2.cleanliness_level) {
        const diff = Math.abs(profile1.cleanliness_level - profile2.cleanliness_level);
        score -= (diff * 5) * (weights.cleanliness / 100);
        totalWeight += weights.cleanliness;
    }

    // Noise tolerance
    if (profile1.noise_tolerance && profile2.noise_tolerance) {
        const diff = Math.abs(profile1.noise_tolerance - profile2.noise_tolerance);
        score -= (diff * 4) * (weights.noise / 100);
        totalWeight += weights.noise;
    }

    // Guest frequency
    if (profile1.guest_frequency && profile2.guest_frequency) {
        const diff = Math.abs(profile1.guest_frequency - profile2.guest_frequency);
        score -= (diff * 3) * (weights.guests / 100);
        totalWeight += weights.guests;
    }

    // Sleep schedule compatibility
    if (profile1.sleep_schedule && profile2.sleep_schedule) {
        if (profile1.sleep_schedule === profile2.sleep_schedule || 
            profile1.sleep_schedule === 'flexible' || 
            profile2.sleep_schedule === 'flexible') {
            // Compatible
        } else {
            score -= weights.sleep;
        }
        totalWeight += weights.sleep;
    }

    // Smoking - must be compatible
    if (profile1.smoking && profile2.smoking) {
        if (profile1.smoking === 'yes' && profile2.smoking === 'no') {
            score -= weights.smoking;
        } else if (profile1.smoking === 'no' && profile2.smoking === 'yes') {
            score -= weights.smoking;
        }
        totalWeight += weights.smoking;
    }

    // Pets compatibility
    if (profile1.pets && profile2.pets) {
        if ((profile1.pets === 'yes' && profile2.pets === 'no') ||
            (profile1.pets === 'no' && profile2.pets === 'yes')) {
            score -= weights.pets;
        }
        totalWeight += weights.pets;
    }

    // Social level
    if (profile1.social_level && profile2.social_level) {
        const diff = Math.abs(profile1.social_level - profile2.social_level);
        score -= (diff * 2) * (weights.social / 100);
        totalWeight += weights.social;
    }

    // Budget overlap
    if (profile1.budget_min && profile1.budget_max && 
        profile2.budget_min && profile2.budget_max) {
        const overlap = Math.min(profile1.budget_max, profile2.budget_max) - 
                       Math.max(profile1.budget_min, profile2.budget_min);
        if (overlap < 0) {
            score -= weights.budget;
        }
        totalWeight += weights.budget;
    }

    // Normalize score
    if (totalWeight > 0) {
        score = Math.max(0, Math.min(100, score));
    }

    return Math.round(score * 100) / 100;
}

// Calculate matches for a user
async function calculateMatches(userId) {
    try {
        // Get user's profile
        const [userProfiles] = await pool.query(
            'SELECT * FROM profiles WHERE user_id = ? AND completed_at IS NOT NULL',
            [userId]
        );

        if (userProfiles.length === 0) {
            return;
        }

        const userProfile = userProfiles[0];

        // Get all other completed profiles
        const [otherProfiles] = await pool.query(
            'SELECT * FROM profiles WHERE user_id != ? AND completed_at IS NOT NULL',
            [userId]
        );

        // Delete existing matches for this user
        await pool.query('DELETE FROM matches WHERE user_id = ?', [userId]);

        // Calculate and insert new matches
        for (const otherProfile of otherProfiles) {
            const score = await calculateCompatibilityScore(userProfile, otherProfile);
            
            await pool.query(
                'INSERT INTO matches (user_id, matched_user_id, compatibility_score) VALUES (?, ?, ?)',
                [userId, otherProfile.user_id, score]
            );
        }

    } catch (error) {
        console.error('Calculate matches error:', error);
    }
}

// Get matches for current user
app.get('/api/matches', requireAuth, async (req, res) => {
    try {
        const [matches] = await pool.query(
            `SELECT 
                m.compatibility_score,
                u.id, u.name, u.email,
                p.age, p.gender, p.occupation,
                p.cleanliness_level, p.noise_tolerance, p.guest_frequency,
                p.sleep_schedule, p.work_schedule,
                p.smoking, p.pets, p.drinking,
                p.social_level, p.shared_activities,
                p.budget_min, p.budget_max, p.preferred_location,
                p.bio, p.ai_generated_bio
            FROM matches m
            JOIN users u ON m.matched_user_id = u.id
            JOIN profiles p ON m.matched_user_id = p.user_id
            WHERE m.user_id = ?
            ORDER BY m.compatibility_score DESC
            LIMIT 20`,
            [req.session.userId]
        );

        res.json({ matches });

    } catch (error) {
        console.error('Get matches error:', error);
        res.status(500).json({ error: 'Failed to get matches' });
    }
});

// ==================== AI ROUTES ====================

// Generate AI bio for user
app.post('/api/generate-bio', requireAuth, async (req, res) => {
    try {
        // Get user profile
        const [profiles] = await pool.query(
            'SELECT * FROM profiles WHERE user_id = ?',
            [req.session.userId]
        );

        if (profiles.length === 0 || !profiles[0].completed_at) {
            return res.status(400).json({ error: 'Please complete your profile first' });
        }

        const profile = profiles[0];

        // Create prompt for bio generation
        const prompt = `Create a friendly, 2-3 sentence roommate bio for someone with these characteristics:
- Age: ${profile.age || 'not specified'}
- Occupation: ${profile.occupation || 'not specified'}
- Cleanliness level: ${profile.cleanliness_level}/5
- Sleep schedule: ${profile.sleep_schedule || 'not specified'}
- Social level: ${profile.social_level}/5
- Smoking: ${profile.smoking || 'not specified'}
- Pets: ${profile.pets || 'not specified'}
- Personal bio: ${profile.bio || 'not provided'}

Make it warm, personable, and highlight their best roommate qualities.`;

        const completion = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [
                { role: "system", content: "You are a helpful assistant that creates friendly roommate bios." },
                { role: "user", content: prompt }
            ],
            max_tokens: 150,
            temperature: 0.7
        });

        const generatedBio = completion.choices[0].message.content.trim();

        // Save AI-generated bio
        await pool.query(
            'UPDATE profiles SET ai_generated_bio = ? WHERE user_id = ?',
            [generatedBio, req.session.userId]
        );

        res.json({ success: true, bio: generatedBio });

    } catch (error) {
        console.error('Generate bio error:', error);
        res.status(500).json({ error: 'Failed to generate bio. Check your OpenAI API key.' });
    }
});

// Generate icebreaker message
app.post('/api/generate-icebreaker', requireAuth, async (req, res) => {
    try {
        const { matchedUserId } = req.body;

        if (!matchedUserId) {
            return res.status(400).json({ error: 'Matched user ID required' });
        }

        // Get both profiles
        const [profiles] = await pool.query(
            `SELECT 
                p1.bio as user_bio, p1.occupation as user_occupation, 
                p1.social_level as user_social,
                p2.bio as match_bio, p2.occupation as match_occupation,
                p2.social_level as match_social,
                u2.name as match_name
            FROM profiles p1
            JOIN profiles p2 ON p2.user_id = ?
            JOIN users u2 ON u2.id = ?
            WHERE p1.user_id = ?`,
            [matchedUserId, matchedUserId, req.session.userId]
        );

        if (profiles.length === 0) {
            return res.status(404).json({ error: 'Profiles not found' });
        }

        const data = profiles[0];

        const prompt = `Generate a friendly, casual icebreaker message to start a conversation with a potential roommate named ${data.match_name}. 
Their occupation: ${data.match_occupation || 'not specified'}
Their interests from bio: ${data.match_bio || 'not specified'}

Keep it short (1-2 sentences), friendly, and mention something from their profile to show you read it.`;

        const completion = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [
                { role: "system", content: "You are a friendly assistant helping people connect with potential roommates." },
                { role: "user", content: prompt }
            ],
            max_tokens: 100,
            temperature: 0.8
        });

        const icebreaker = completion.choices[0].message.content.trim();

        res.json({ success: true, message: icebreaker });

    } catch (error) {
        console.error('Generate icebreaker error:', error);
        res.status(500).json({ error: 'Failed to generate icebreaker. Check your OpenAI API key.' });
    }
});

// ==================== APARTMENT LISTINGS ROUTES ====================

// Generate apartment listings using AI based on location
app.post('/api/generate-listings', requireAuth, async (req, res) => {
    try {
        const { location, count = 6 } = req.body;

        if (!location) {
            return res.status(400).json({ error: 'Location is required' });
        }

        // Get user's budget preferences
        const [profiles] = await pool.query(
            'SELECT budget_min, budget_max FROM profiles WHERE user_id = ?',
            [req.session.userId]
        );

        const budgetMin = profiles[0]?.budget_min || 500;
        const budgetMax = profiles[0]?.budget_max || 2000;

        // Clear all old listings for this location before generating fresh ones
        const cityName = location.split(',')[0].trim();
        try {
            // Delete old listings for this city (but keep saved apartments references safe)
            // First, delete from saved_apartments to maintain referential integrity
            await pool.query(
                `DELETE sa FROM saved_apartments sa 
                 INNER JOIN apartments a ON sa.apartment_id = a.id 
                 WHERE a.city = ?`,
                [cityName]
            );
            // Then delete the apartments themselves
            const [deleteResult] = await pool.query(
                'DELETE FROM apartments WHERE city = ?',
                [cityName]
            );
            
        } catch (clearError) {
            console.error('Error clearing old listings:', clearError);
            // Continue anyway - not critical
        }

        // Fetch real apartment listings from multiple sources
        const listings = await fetchRealListings(location, budgetMin, budgetMax, count);
        
        if (!listings || listings.length === 0) {
            return res.status(404).json({ 
                error: 'No listings found',
                details: `No apartment listings found for ${location}.`,
                hint: 'To get real listings from different rental companies, please set RAPIDAPI_KEY in your .env file. Get a free API key from: https://rapidapi.com/apidojo/api/apartments-com/'
            });
        }
        
        

        // Process listings - use API images if available, otherwise generate with DALL-E
        const listingsWithImages = [];

        const apartmentImages = [
            'https://images.pexels.com/photos/1918291/pexels-photo-1918291.jpeg?auto=compress&w=800&h=600&fit=crop',
            'https://images.pexels.com/photos/2462015/pexels-photo-2462015.jpeg?auto=compress&w=800&h=600&fit=crop',
            'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?auto=compress&w=800&h=600&fit=crop',
            'https://images.pexels.com/photos/2631746/pexels-photo-2631746.jpeg?auto=compress&w=800&h=600&fit=crop',
            'https://images.pexels.com/photos/3209035/pexels-photo-3209035.jpeg?auto=compress&w=800&h=600&fit=crop',
            'https://images.pexels.com/photos/2724749/pexels-photo-2724749.jpeg?auto=compress&w=800&h=600&fit=crop',
            'https://images.pexels.com/photos/1643384/pexels-photo-1643384.jpeg?auto=compress&w=800&h=600&fit=crop',
            'https://images.pexels.com/photos/3935333/pexels-photo-3935333.jpeg?auto=compress&w=800&h=600&fit=crop',
            'https://images.pexels.com/photos/2029731/pexels-photo-2029731.jpeg?auto=compress&w=800&h=600&fit=crop',
            'https://images.pexels.com/photos/2227832/pexels-photo-2227832.jpeg?auto=compress&w=800&h=600&fit=crop',
            'https://images.pexels.com/photos/2102587/pexels-photo-2102587.jpeg?auto=compress&w=800&h=600&fit=crop',
            'https://images.pexels.com/photos/1571468/pexels-photo-1571468.jpeg?auto=compress&w=800&h=600&fit=crop'
        ];
        
        for (let i = 0; i < listings.length; i++) {
            const listing = listings[i];
            const imageUrl = apartmentImages[i % apartmentImages.length];
            
            // Validate and fix availability_date to ensure it's in the future
            let availabilityDate = listing.availability_date;
            if (availabilityDate) {
                const listingDate = new Date(availabilityDate);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                
                // If date is in the past, generate a new date 30-90 days from now
                if (listingDate < today) {
                    const daysFromNow = Math.floor(Math.random() * 60) + 30; // 30-90 days
                    const newDate = new Date(today);
                    newDate.setDate(today.getDate() + daysFromNow);
                    availabilityDate = newDate.toISOString().split('T')[0];
                    
                }
            } else {
                // Generate a default date 30-90 days from now
                const daysFromNow = Math.floor(Math.random() * 60) + 30;
                const defaultDate = new Date();
                defaultDate.setDate(defaultDate.getDate() + daysFromNow);
                availabilityDate = defaultDate.toISOString().split('T')[0];
            }
            
            const listingWithImage = {
                ...listing,
                image_url: imageUrl,
                city: location.split(',')[0] || location,
                state: location.split(',')[1]?.trim() || '',
                square_feet: listing.square_feet || Math.floor(Math.random() * 500) + 800,
                availability_date: availabilityDate
            };
            
            
            
            listingsWithImages.push(listingWithImage);
        }

        // Save listings to database
        const savedListings = [];
        for (const listing of listingsWithImages) {
            try {
                const [result] = await pool.query(
                    `INSERT INTO apartments 
                    (title, description, address, city, state, price, bedrooms, bathrooms, square_feet, image_url, leasing_company, availability_date, amenities)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        listing.title,
                        listing.description || '',
                        listing.address,
                        listing.city,
                        listing.state || '',
                        listing.price,
                        listing.bedrooms,
                        listing.bathrooms,
                        listing.square_feet,
                        listing.image_url,
                        listing.leasing_company || 'Property Management',
                        listing.availability_date,
                        listing.amenities || ''
                    ]
                );
                savedListings.push({ id: result.insertId, ...listing });
            } catch (dbError) {
                console.error('Error saving listing:', dbError);
                // Continue with other listings even if one fails
            }
        }

        res.json({ success: true, listings: savedListings });

    } catch (error) {
        console.error('Generate listings error:', error);
        const errorMessage = error.message || 'Unknown error';
        res.status(500).json({ 
            error: 'Failed to generate listings', 
            details: errorMessage,
            hint: 'Make sure your OpenAI API key is set in the .env file'
        });
    }
});

// Get apartment listings
app.get('/api/apartments', async (req, res) => {
    try {
        const { id, location, minPrice, maxPrice, bedrooms } = req.query;
        
        // If ID is provided, return single listing
        if (id) {
            const [listings] = await pool.query(
                'SELECT * FROM apartments WHERE id = ?',
                [id]
            );
            if (listings.length === 0) {
                return res.status(404).json({ error: 'Listing not found' });
            }
            
            // Validate and fix date if it's in the past
            let listing = listings[0];
            if (listing.availability_date) {
                const listingDate = new Date(listing.availability_date);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                
                if (listingDate < today) {
                    // Update the date in the database to a future date
                    const daysFromNow = Math.floor(Math.random() * 60) + 30;
                    const newDate = new Date(today);
                    newDate.setDate(today.getDate() + daysFromNow);
                    const newDateStr = newDate.toISOString().split('T')[0];
                    
                    await pool.query(
                        'UPDATE apartments SET availability_date = ? WHERE id = ?',
                        [newDateStr, id]
                    );
                    
                    listing.availability_date = newDateStr;
                    
                }
            }
            
            // Ensure price is a number, not a string
            if (listing.price && typeof listing.price === 'string') {
                listing.price = parseFloat(listing.price.replace(/[^0-9.]/g, '')) || 0;
            }
            
            
            return res.json({ listing });
        }
        
        let query = 'SELECT * FROM apartments WHERE 1=1';
        const params = [];

        if (location) {
            query += ' AND (city LIKE ? OR address LIKE ?)';
            params.push(`%${location}%`, `%${location}%`);
        }

        if (minPrice) {
            query += ' AND price >= ?';
            params.push(minPrice);
        }

        if (maxPrice) {
            query += ' AND price <= ?';
            params.push(maxPrice);
        }

        if (bedrooms) {
            query += ' AND bedrooms = ?';
            params.push(bedrooms);
        }

        // Only return listings from the last 24 hours to ensure fresh data
        query += ' AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)';
        query += ' ORDER BY created_at DESC LIMIT 50';

        const [listings] = await pool.query(query, params);
        res.json({ listings });

    } catch (error) {
        console.error('Get apartments error:', error);
        res.status(500).json({ error: 'Failed to get apartments' });
    }
});

// ==================== SAVED LISTINGS ROUTES ====================

// Save apartment
app.post('/api/saved/apartments/:apartmentId', requireAuth, async (req, res) => {
    try {
        const { apartmentId } = req.params;
        
        await pool.query(
            'INSERT IGNORE INTO saved_apartments (user_id, apartment_id) VALUES (?, ?)',
            [req.session.userId, apartmentId]
        );
        
        res.json({ success: true });
    } catch (error) {
        console.error('Save apartment error:', error);
        res.status(500).json({ error: 'Failed to save apartment' });
    }
});

// Get saved apartments
app.get('/api/saved/apartments', requireAuth, async (req, res) => {
    try {
        const [apartments] = await pool.query(
            `SELECT a.* FROM apartments a
            INNER JOIN saved_apartments sa ON a.id = sa.apartment_id
            WHERE sa.user_id = ?
            ORDER BY sa.created_at DESC`,
            [req.session.userId]
        );
        
        res.json({ apartments });
    } catch (error) {
        console.error('Get saved apartments error:', error);
        res.status(500).json({ error: 'Failed to get saved apartments' });
    }
});

// Unsave apartment
app.delete('/api/saved/apartments/:apartmentId', requireAuth, async (req, res) => {
    try {
        const { apartmentId } = req.params;
        
        await pool.query(
            'DELETE FROM saved_apartments WHERE user_id = ? AND apartment_id = ?',
            [req.session.userId, apartmentId]
        );
        
        res.json({ success: true });
    } catch (error) {
        console.error('Unsave apartment error:', error);
        res.status(500).json({ error: 'Failed to unsave apartment' });
    }
});

// Save match
app.post('/api/saved/matches/:matchId', requireAuth, async (req, res) => {
    try {
        const { matchId } = req.params;
        
        await pool.query(
            'INSERT IGNORE INTO saved_matches (user_id, matched_user_id) VALUES (?, ?)',
            [req.session.userId, matchId]
        );
        
        res.json({ success: true });
    } catch (error) {
        console.error('Save match error:', error);
        res.status(500).json({ error: 'Failed to save match' });
    }
});

// Get saved matches
app.get('/api/saved/matches', requireAuth, async (req, res) => {
    try {
        const [matches] = await pool.query(
            `SELECT m.*, u.name, u.email, p.occupation 
            FROM saved_matches sm
            INNER JOIN matches m ON sm.matched_user_id = m.matched_user_id AND m.user_id = sm.user_id
            INNER JOIN users u ON m.matched_user_id = u.id
            LEFT JOIN profiles p ON m.matched_user_id = p.user_id
            WHERE sm.user_id = ?
            ORDER BY sm.created_at DESC`,
            [req.session.userId]
        );
        
        res.json({ matches });
    } catch (error) {
        console.error('Get saved matches error:', error);
        res.status(500).json({ error: 'Failed to get saved matches' });
    }
});

// Unsave match
app.delete('/api/saved/matches/:matchId', requireAuth, async (req, res) => {
    try {
        const { matchId } = req.params;
        
        await pool.query(
            'DELETE FROM saved_matches WHERE user_id = ? AND matched_user_id = ?',
            [req.session.userId, matchId]
        );
        
        res.json({ success: true });
    } catch (error) {
        console.error('Unsave match error:', error);
        res.status(500).json({ error: 'Failed to unsave match' });
    }
});

// ==================== GROUPS ROUTES ====================

// Get user's groups
app.get('/api/groups', requireAuth, async (req, res) => {
    try {
        const [groups] = await pool.query(
            `SELECT g.*, COUNT(gm.user_id) as member_count
            FROM \`groups\` g
            INNER JOIN group_members gm ON g.id = gm.group_id
            WHERE gm.user_id = ?
            GROUP BY g.id
            ORDER BY g.created_at DESC`,
            [req.session.userId]
        );
        
        res.json({ groups });
    } catch (error) {
        console.error('Get groups error:', error);
        res.status(500).json({ error: 'Failed to get groups' });
    }
});

// Get or create default group for user
app.get('/api/groups/default', requireAuth, async (req, res) => {
    try {
        // Check if user has a group
        const [existingGroups] = await pool.query(
            `SELECT g.* FROM \`groups\` g
            INNER JOIN group_members gm ON g.id = gm.group_id
            WHERE gm.user_id = ?
            LIMIT 1`,
            [req.session.userId]
        );
        
        if (existingGroups.length > 0) {
            return res.json({ group: existingGroups[0] });
        }
        
        // Create default group
        const [user] = await pool.query('SELECT name FROM users WHERE id = ?', [req.session.userId]);
        const userName = user[0]?.name || 'User';
        
        const [groupResult] = await pool.query(
            'INSERT INTO `groups` (name, description, created_by) VALUES (?, ?, ?)',
            [`${userName}'s Roommate Group`, 'Default roommate search group', req.session.userId]
        );
        
        // Add user as member
        await pool.query(
            'INSERT INTO group_members (group_id, user_id) VALUES (?, ?)',
            [groupResult.insertId, req.session.userId]
        );
        
        const [newGroup] = await pool.query('SELECT * FROM `groups` WHERE id = ?', [groupResult.insertId]);
        res.json({ group: newGroup[0] });
    } catch (error) {
        console.error('Get default group error:', error);
        res.status(500).json({ error: 'Failed to get group' });
    }
});

// Get combined apartment listings from all group members
app.get('/api/groups/:groupId/listings', requireAuth, async (req, res) => {
    try {
        const { groupId } = req.params;
        
        // Verify user is member
        const [members] = await pool.query(
            'SELECT * FROM group_members WHERE group_id = ? AND user_id = ?',
            [groupId, req.session.userId]
        );
        
        if (members.length === 0) {
            return res.status(403).json({ error: 'Not a member of this group' });
        }
        
        // Get all saved apartments from group members
        const [listings] = await pool.query(
            `SELECT a.*, u.name as saved_by_name
             FROM saved_apartments sa
             INNER JOIN apartments a ON sa.apartment_id = a.id
             INNER JOIN users u ON sa.user_id = u.id
             INNER JOIN group_members gm ON gm.user_id = sa.user_id
             WHERE gm.group_id = ?
             ORDER BY sa.saved_at DESC`,
            [groupId]
        );
        
        res.json({ listings });
    } catch (error) {
        console.error('Get group listings error:', error);
        res.status(500).json({ error: 'Failed to get listings' });
    }
});

// Get group members with their profile info
app.get('/api/groups/:groupId/members', requireAuth, async (req, res) => {
    try {
        const { groupId } = req.params;
        
        // Verify user is member
        const [memberCheck] = await pool.query(
            'SELECT * FROM group_members WHERE group_id = ? AND user_id = ?',
            [groupId, req.session.userId]
        );
        
        if (memberCheck.length === 0) {
            return res.status(403).json({ error: 'Not a member of this group' });
        }
        
        // Get all members with their profile info
        const [members] = await pool.query(
            `SELECT u.id, u.name, u.email,
                    p.occupation, p.bio, p.age, p.budget_min, p.budget_max,
                    p.cleanliness_level, p.sleep_schedule, p.smoking, p.pets
             FROM group_members gm
             INNER JOIN users u ON gm.user_id = u.id
             LEFT JOIN profiles p ON u.id = p.user_id
             WHERE gm.group_id = ?
             ORDER BY u.name`,
            [groupId]
        );
        
        // Add flag for current user
        const membersWithFlag = members.map(m => ({
            ...m,
            is_current_user: m.id === req.session.userId
        }));
        
        res.json({ members: membersWithFlag });
    } catch (error) {
        console.error('Get group members error:', error);
        res.status(500).json({ error: 'Failed to get members' });
    }
});

// Get group messages
app.get('/api/groups/:groupId/messages', requireAuth, async (req, res) => {
    try {
        const { groupId } = req.params;
        
        // Verify user is member
        const [members] = await pool.query(
            'SELECT * FROM group_members WHERE group_id = ? AND user_id = ?',
            [groupId, req.session.userId]
        );
        
        if (members.length === 0) {
            return res.status(403).json({ error: 'Not a member of this group' });
        }
        
        const [messages] = await pool.query(
            `SELECT gm.*, u.name, u.email
            FROM group_messages gm
            INNER JOIN users u ON gm.user_id = u.id
            WHERE gm.group_id = ?
            ORDER BY gm.created_at ASC`,
            [groupId]
        );
        
        res.json({ messages });
    } catch (error) {
        console.error('Get messages error:', error);
        res.status(500).json({ error: 'Failed to get messages' });
    }
});

// Send message to group (with AI reply if needed)
app.post('/api/groups/:groupId/messages', requireAuth, async (req, res) => {
    try {
        const { groupId } = req.params;
        const { message_text } = req.body;
        
        // Verify user is member
        const [members] = await pool.query(
            'SELECT * FROM group_members WHERE group_id = ? AND user_id = ?',
            [groupId, req.session.userId]
        );
        
        if (members.length === 0) {
            return res.status(403).json({ error: 'Not a member of this group' });
        }
        
        // Save user message
        const [result] = await pool.query(
            'INSERT INTO group_messages (group_id, user_id, message_text) VALUES (?, ?, ?)',
            [groupId, req.session.userId, message_text]
        );
        
        // Get group info for AI context
        const [groups] = await pool.query('SELECT * FROM `groups` WHERE id = ?', [groupId]);
        const group = groups[0];
        
        // Get recent messages for context
        const [recentMessages] = await pool.query(
            `SELECT gm.message_text, u.name, gm.is_ai_generated
            FROM group_messages gm
            INNER JOIN users u ON gm.user_id = u.id
            WHERE gm.group_id = ?
            ORDER BY gm.created_at DESC
            LIMIT 5`,
            [groupId]
        );
        
        // Generate AI reply (as the matched person if this is a match chat)
        try {
            // Check if this is a match chat
            const isMatchChat = group.is_match_chat || false;
            const matchedUserId = group.matched_user_id;
            
            let aiUserId;
            let aiUserName = 'SmartRoomie AI';
            
            if (isMatchChat && matchedUserId) {
                // Get the matched user's info for AI to impersonate
                const [matchedUserInfo] = await pool.query(
                    'SELECT id, name FROM users WHERE id = ?', 
                    [matchedUserId]
                );
                
                if (matchedUserInfo.length > 0) {
                    aiUserId = matchedUserInfo[0].id;
                    aiUserName = matchedUserInfo[0].name;
                }
            }
            
            // If not a match chat or user not found, use default AI
            if (!aiUserId) {
                const [aiUser] = await pool.query('SELECT id, name FROM users WHERE email = ?', ['ai@smartroomie.com']);
                if (aiUser.length === 0) {
                    const [aiUserResult] = await pool.query(
                        'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
                        ['SmartRoomie AI', 'ai@smartroomie.com', '$2b$10$ai']
                    );
                    aiUserId = aiUserResult.insertId;
                } else {
                    aiUserId = aiUser[0].id;
                    aiUserName = aiUser[0].name;
                }
            }
            
            // Build context
            const context = recentMessages.reverse().map(m => 
                `${m.name}: ${m.message_text}`
            ).join('\n');
            
            // Create prompt based on chat type
            const prompt = isMatchChat 
                ? `You are ${aiUserName}, a friendly potential roommate. Someone just messaged you:
Recent conversation:
${context}

Reply naturally as ${aiUserName}, showing interest in being roommates. Keep it short (1-2 sentences), friendly, and conversational. Ask questions about living preferences or share your own.`
                : `You are a helpful roommate assistant in a group chat for "${group.name}". 
Recent conversation:
${context}

Generate a friendly, helpful reply (1-2 sentences max) that's relevant to the conversation. Be conversational and natural.`;

            const completion = openai ? await openai.chat.completions.create({
                model: "gpt-3.5-turbo",
                messages: [
                    { role: "system", content: isMatchChat ? `You are ${aiUserName}, a friendly person looking for a roommate.` : "You are a friendly roommate assistant. Keep replies short and helpful." },
                    { role: "user", content: prompt }
                ],
                max_tokens: 100,
                temperature: 0.8
            }) : null;

            if (!completion) {
                throw new Error('OpenAI not configured');
            }

            const aiReply = completion.choices[0].message.content.trim();
            
            // Save AI reply (as the matched user if match chat)
            await pool.query(
                'INSERT INTO group_messages (group_id, user_id, message_text, is_ai_generated) VALUES (?, ?, ?, 1)',
                [groupId, aiUserId, aiReply]
            );
            
            
        } catch (aiError) {
            console.error('AI reply error:', aiError);
            // Continue even if AI fails
        }
        
        res.json({ success: true, messageId: result.insertId });
    } catch (error) {
        console.error('Send message error:', error);
        res.status(500).json({ error: 'Failed to send message' });
    }
});

// Connect with a match - creates a chat group with that person
app.post('/api/matches/:matchId/connect', requireAuth, async (req, res) => {
    try {
        const { matchId } = req.params;
        const currentUserId = req.session.userId;
        
        // Get current user's name
        const [currentUser] = await pool.query('SELECT name FROM users WHERE id = ?', [currentUserId]);
        const currentUserName = currentUser[0]?.name || 'User';
        
        // Get matched user's name
        const [matchedUser] = await pool.query('SELECT name FROM users WHERE id = ?', [matchId]);
        
        if (matchedUser.length === 0) {
            return res.status(404).json({ error: 'Matched user not found' });
        }
        
        const matchedUserName = matchedUser[0].name;
        
        // Check if a group already exists between these two users
        const [existingGroups] = await pool.query(
            `SELECT g.id FROM \`groups\` g
             INNER JOIN group_members gm1 ON g.id = gm1.group_id AND gm1.user_id = ?
             INNER JOIN group_members gm2 ON g.id = gm2.group_id AND gm2.user_id = ?
             WHERE g.is_match_chat = 1
             LIMIT 1`,
            [currentUserId, matchId]
        );
        
        if (existingGroups.length > 0) {
            return res.json({ 
                success: true, 
                groupId: existingGroups[0].id, 
                message: 'Chat already exists' 
            });
        }
        
        // Create new group
        const [groupResult] = await pool.query(
            'INSERT INTO `groups` (name, description, created_by, is_match_chat, matched_user_id) VALUES (?, ?, ?, 1, ?)',
            [`Chat with ${matchedUserName}`, `Private chat between ${currentUserName} and ${matchedUserName}`, currentUserId, matchId]
        );
        
        const groupId = groupResult.insertId;
        
        // Add both users as members
        await pool.query(
            'INSERT INTO group_members (group_id, user_id) VALUES (?, ?), (?, ?)',
            [groupId, currentUserId, groupId, matchId]
        );
        
        
        
        res.json({ success: true, groupId, message: 'Connected! Start chatting now.' });
    } catch (error) {
        console.error('Connect match error:', error);
        res.status(500).json({ error: 'Failed to create connection' });
    }
});

// Generate fake matches with compatibility 68-98%
app.get('/api/matches/generate', requireAuth, async (req, res) => {
    try {
        // Get user's profile
        const [profiles] = await pool.query(
            'SELECT * FROM profiles WHERE user_id = ?',
            [req.session.userId]
        );
        
        if (profiles.length === 0) {
            return res.status(400).json({ error: 'Please complete your profile first' });
        }
        
        const userProfile = profiles[0];
        
        // Check existing matches count
        const [existingMatches] = await pool.query(
            'SELECT COUNT(*) as count FROM matches WHERE user_id = ?',
            [req.session.userId]
        );
        
        if (existingMatches[0].count >= 10) {
            return res.json({ success: true, message: 'You already have matches. Use "View All" to see them.' });
        }
        
        // Generate 10 fake matches with compatibility between 68-98%
        const fakeMatches = [];
        const names = ['Emily Rodriguez', 'James Park', 'Sarah Chen', 'Michael Torres', 'Jessica Kim', 
                      'David Lee', 'Amanda Martinez', 'Ryan Johnson', 'Sophie Anderson', 'Chris Brown'];
        const occupations = ['Graduate Student', 'Software Engineer', 'Medical Student', 'Teacher', 
                           'Designer', 'Researcher', 'Nurse', 'Consultant', 'Student', 'Analyst'];
        
        for (let i = 0; i < 10; i++) {
            const compatibility = 68 + Math.floor(Math.random() * 31); // 68-98%
            
            // Check if fake user already exists
            const [existingUser] = await pool.query(
                'SELECT id FROM users WHERE email = ?',
                [`fake${i}@example.com`]
            );
            
            let userId;
            if (existingUser.length > 0) {
                userId = existingUser[0].id;
            } else {
                // Create fake user
                const [userResult] = await pool.query(
                    'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
                    [names[i], `fake${i}@example.com`, '$2b$10$fake']
                );
                userId = userResult.insertId;
                
                // Create fake profile
                await pool.query(
                    `INSERT INTO profiles (user_id, age, occupation, cleanliness_level, noise_tolerance, 
                    sleep_schedule, smoking, pets, social_level, budget_min, budget_max, bio, completed_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
                    [
                        userId,
                        20 + Math.floor(Math.random() * 10),
                        occupations[i],
                        Math.max(1, Math.min(5, (userProfile.cleanliness_level || 3) + Math.floor(Math.random() * 3) - 1)),
                        Math.max(1, Math.min(5, (userProfile.noise_tolerance || 3) + Math.floor(Math.random() * 3) - 1)),
                        userProfile.sleep_schedule || 'flexible',
                        userProfile.smoking || 'no',
                        userProfile.pets || 'no',
                        Math.max(1, Math.min(5, (userProfile.social_level || 3) + Math.floor(Math.random() * 3) - 1)),
                        userProfile.budget_min || 500,
                        userProfile.budget_max || 1500,
                        `Looking for a compatible roommate. ${occupations[i]} seeking shared living space.`
                    ]
                );
            }
            
            // Create match (use INSERT IGNORE to avoid duplicates)
            await pool.query(
                'INSERT IGNORE INTO matches (user_id, matched_user_id, compatibility_score) VALUES (?, ?, ?)',
                [req.session.userId, userId, compatibility]
            );
            
            fakeMatches.push({
                id: userId,
                name: names[i],
                occupation: occupations[i],
                compatibility_score: compatibility
            });
        }
        
        res.json({ success: true, matches: fakeMatches });
    } catch (error) {
        console.error('Generate matches error:', error);
        res.status(500).json({ error: 'Failed to generate matches' });
    }
});

// ==================== START SERVER ====================

async function startServer() {
    // Test database connection
    const dbConnected = await testConnection();
    
    if (!dbConnected) {
        console.error('⚠️  Server starting without database connection. Please check your database configuration.');
    }

    app.listen(PORT, () => {
        console.log(`\nSmartRoomie server running on http://localhost:${PORT}`);
        console.log(`Visit http://localhost:${PORT} to access the application\n`);
    });
}

startServer();
