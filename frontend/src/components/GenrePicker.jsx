import { XIcon } from "lucide-react";
import { useState } from "react";
import { GENRE_SUGGESTIONS, MAX_GENRES } from "../lib/utils";

const GenrePicker = ({ value, onChange }) => {
  const [input, setInput] = useState("");

  const add = (raw) => {
    const genre = raw.trim().toLowerCase();
    if (!genre || genre.length > 30 || value.includes(genre) || value.length >= MAX_GENRES) return;
    onChange([...value, genre]);
    setInput("");
  };

  const remove = (genre) => onChange(value.filter((g) => g !== genre));

  const atLimit = value.length >= MAX_GENRES;

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-2 min-h-8">
        {value.map((genre) => (
          <span key={genre} className="badge badge-primary gap-1 capitalize">
            {genre}
            <button type="button" onClick={() => remove(genre)} aria-label={`Remove ${genre}`}>
              <XIcon className="size-3" />
            </button>
          </span>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          className="input input-bordered input-sm flex-1"
          placeholder={atLimit ? `Up to ${MAX_GENRES} genres` : "Add a genre and press Enter"}
          aria-label="Add genre"
          maxLength={30}
          disabled={atLimit}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(input);
            }
          }}
        />
        <button type="button" className="btn btn-sm" disabled={atLimit || !input.trim()} onClick={() => add(input)}>
          Add
        </button>
      </div>

      {!atLimit && (
        <div className="flex flex-wrap gap-1 mt-2">
          {GENRE_SUGGESTIONS.filter((g) => !value.includes(g)).map((genre) => (
            <button
              key={genre}
              type="button"
              className="badge badge-ghost capitalize cursor-pointer hover:badge-primary"
              onClick={() => add(genre)}
            >
              + {genre}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default GenrePicker;
