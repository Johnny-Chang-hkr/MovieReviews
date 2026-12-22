import Movie from "../models/Movie.js";
import { SORTS } from "../middleware/validate.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

//-----------------------Get All------------------------------
// Supports ?q=&genre=&minRating=&sort=&page=&limit= (validated by validateListQuery)
export async function getAllMovies(req, res) {
  try {
    const { q, sort, genre, minRating, page, limit } = req.listQuery;

    const filter = {};
    if (q) {
      const pattern = new RegExp(escapeRegex(q), "i");
      filter.$or = [{ title: pattern }, { name: pattern }];
    }
    if (genre) filter.genres = genre;
    if (minRating) filter.rating = { $gte: minRating };

    const [items, total] = await Promise.all([
      Movie.find(filter)
        .sort(SORTS[sort])
        .skip((page - 1) * limit)
        .limit(limit),
      Movie.countDocuments(filter),
    ]);

    res.status(200).json({
      items,
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    console.error("Error in getAllMovies controller", error);
    res.status(500).json({ message: "Internal server error" });
  }
}

//-----------------------Stats---------------------------------
export async function getStats(req, res) {
  try {
    const [result] = await Movie.aggregate([
      {
        $facet: {
          totals: [{ $group: { _id: null, count: { $sum: 1 }, average: { $avg: "$rating" } } }],
          distribution: [{ $group: { _id: { $round: ["$rating", 0] }, count: { $sum: 1 } } }],
          topGenres: [
            { $unwind: "$genres" },
            { $group: { _id: "$genres", count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
            { $limit: 8 },
          ],
        },
      },
    ]);

    const totals = result.totals[0];
    const distribution = Array(10).fill(0);
    for (const bucket of result.distribution) distribution[bucket._id - 1] = bucket.count;

    res.json({
      total: totals?.count ?? 0,
      averageRating: totals ? Math.round(totals.average * 10) / 10 : null,
      distribution, // index 0 = rating 1 ... index 9 = rating 10
      topGenres: result.topGenres.map(({ _id, count }) => ({ genre: _id, count })),
    });
  } catch (error) {
    console.error("Error in getStats controller", error);
    res.status(500).json({ message: "Internal server error" });
  }
}

//-------------------Get movie by ID----------------------------
export async function getMovieById(req, res) {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) return res.status(404).json({ message: "Movie not found!" });
    res.json(movie);
  } catch (error) {
    console.error("Error in getMovieById controller", error);
    res.status(500).json({ message: "Internal server error" });
  }
}

//-------------------------Create-------------------------------

export async function createAMovie(req, res) {
  try {
    const movie = new Movie({
      ...req.validated,
      name: req.user.username,
      owner: req.user.id,
    });

    const savedMovie = await movie.save();
    res.status(201).json(savedMovie);
  } catch (error) {
    console.error("Error in createAMovie controller", error);
    res.status(500).json({ message: "Internal server error" });
  }
}

// Loads the review and checks it belongs to the signed-in user.
async function findOwnedMovie(req, res) {
  const movie = await Movie.findById(req.params.id);
  if (!movie) {
    res.status(404).json({ message: "Movie not found!" });
    return null;
  }
  if (!movie.owner || movie.owner.toString() !== req.user.id) {
    res.status(403).json({ message: "You can only change your own reviews" });
    return null;
  }
  return movie;
}

//-------------------------Update--------------------------------
export async function updateMovie(req, res) {
  try {
    const movie = await findOwnedMovie(req, res);
    if (!movie) return;

    movie.set(req.validated);
    const updatedMovie = await movie.save();
    res.status(200).json({ message: "Review updated successfully", movie: updatedMovie });
  } catch (error) {
    console.error("Error in updateMovie controller", error);
    res.status(500).json({ message: "Internal server error" });
  }
}
//-------------------------Delete--------------------------------
export async function deleteAMovie(req, res) {
  try {
    const movie = await findOwnedMovie(req, res);
    if (!movie) return;

    await movie.deleteOne();
    res.json({ message: "Movie deleted successfully!" });
  } catch (error) {
    console.error("Error in deleteAMovie controller", error);
    res.status(500).json({ message: "Internal server error" });
  }
}
