/**
 * Demo Data for DriveVault Video Gallery
 * Provides realistic video entries with working preview videos & high-res posters
 * so the gallery looks stunning out-of-the-box before the user connects their Google Drive.
 */

export const DEMO_VIDEOS = [
  {
    id: "demo-1",
    driveId: "demo_tears_of_steel",
    name: "Tears of Steel — Sci-Fi VFX Short Film (4K Remaster).mp4",
    title: "Tears of Steel — Sci-Fi VFX Short",
    category: "Movies",
    size: 2415919104, // ~2.25 GB
    createdTime: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    mimeType: "video/mp4",
    duration: "12:14",
    resolution: "4K UHD",
    description: "Futuristic VFX demonstration set in Amsterdam with cybernetic warriors and dystopian giant mechs.",
    thumbnail: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1200&q=80",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
    isGoogleDrive: false,
    tags: ["Sci-Fi", "VFX", "4K", "Action"]
  },
  {
    id: "demo-2",
    driveId: "demo_aurora_borealis",
    name: "Northern Lights in 8K — Arctic Expedition 2026.mkv",
    title: "Arctic Expedition: Northern Lights 8K",
    category: "Travel",
    size: 5120894000, // ~4.76 GB
    createdTime: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    mimeType: "video/x-matroska",
    duration: "18:45",
    resolution: "8K HDR",
    description: "Time-lapse footage of Aurora Borealis captured across Tromsø, Norway and Lapland during polar night.",
    thumbnail: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1200&q=80",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    isGoogleDrive: false,
    tags: ["Nature", "Travel", "Aurora", "Timelapse"]
  },
  {
    id: "demo-3",
    driveId: "demo_cyberpunk_tokyo",
    name: "Tokyo Neo-Shinjuku Night Walk (Binaural Audio).mp4",
    title: "Tokyo Cyberpunk Night Walk 60FPS",
    category: "Vlog",
    size: 3820120400, // ~3.55 GB
    createdTime: new Date(Date.now() - 1000 * 60 * 60 * 24 * 8).toISOString(),
    mimeType: "video/mp4",
    duration: "45:30",
    resolution: "4K 60FPS",
    description: "Rainy evening stroll through the neon alleys of Kabukicho and Shinjuku with binaural street ambience.",
    thumbnail: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1200&q=80",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    isGoogleDrive: false,
    tags: ["Japan", "Night", "Street", "4K60"]
  },
  {
    id: "demo-4",
    driveId: "demo_sintel_animation",
    name: "Sintel — The Dragon Hunter Animated Odyssey.mp4",
    title: "Sintel — Animated Epic Fantasy",
    category: "Animation",
    size: 1850320100, // ~1.72 GB
    createdTime: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
    mimeType: "video/mp4",
    duration: "15:22",
    resolution: "1080p FHD",
    description: "Emotional fantasy journey of a lonely warrior girl searching for her companion baby dragon.",
    thumbnail: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1200&q=80",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
    isGoogleDrive: false,
    tags: ["Animation", "Fantasy", "Story"]
  },
  {
    id: "demo-5",
    driveId: "demo_interstellar_deep_space",
    name: "Deep Space Exploration — James Webb Telescope 4K.mp4",
    title: "James Webb Telescope: Cosmic Wonders",
    category: "Documentary",
    size: 4200150900, // ~3.91 GB
    createdTime: new Date(Date.now() - 1000 * 60 * 60 * 24 * 18).toISOString(),
    mimeType: "video/mp4",
    duration: "24:10",
    resolution: "4K HDR",
    description: "Visual journey into deep field galaxies, gravitational lenses, and newborn nebulae captured by JWST.",
    thumbnail: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    isGoogleDrive: false,
    tags: ["Space", "Documentary", "Cosmos"]
  },
  {
    id: "demo-6",
    driveId: "demo_supercar_track_day",
    name: "Nürburgring Nordschleife Hotlap Onboard Cam.mp4",
    title: "Nürburgring GT3 RS Track Lap",
    category: "Motorsport",
    size: 2950800100, // ~2.74 GB
    createdTime: new Date(Date.now() - 1000 * 60 * 60 * 24 * 25).toISOString(),
    mimeType: "video/mp4",
    duration: "06:49",
    resolution: "4K 60FPS",
    description: "High-octane telemetry-overlaid lap record at the infamous Green Hell in dry autumn conditions.",
    thumbnail: "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1200&q=80",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4",
    isGoogleDrive: false,
    tags: ["Racing", "Motorsport", "POV"]
  }
];
