import React, { useState, useEffect, useMemo } from 'react';
import { countCharacters, suggestCharacters } from '../utils/characterSuggest';
import TimelineFields, { timelineDefaults } from './TimelineFields';
import './AddComic.css';
import { renderStars, coverSrc, slug } from '../utils/utils';


// placement (new books only): { anchor: comic, side: 'before' | 'after' } puts
// the book right next to anchor, in anchor's era; { era } just preselects one.
const AddComic = ({ onClose, onComicSaved, onComicDeleted, comic = null, token = null, placement = null }) => {
    const anchor = !comic && placement?.anchor ? placement.anchor : null;
    const [title, setTitle] = useState(comic ? comic.TITLE : '');
    const [year, setYear] = useState(comic ? comic.YEAR : '');
    const [hardcover, setHardcover] = useState(comic ? comic.HARDCOVER === 'Hardcover' : false);
    const [purchaseStatus, setPurchaseStatus] = useState(comic ? comic.PURCHASE_STATUS : 'Not Purchased');
    const [description, setDescription] = useState(comic ? comic.DESCRIPTION : '');
    const [keyCharacters, setKeyCharacters] = useState(comic ? comic.KEY_CHARACTERS : []);
    const [keyCharacterInput, setKeyCharacterInput] = useState('');
    const [existingCharacters, setExistingCharacters] = useState([]); // Holds all characters from the database
    const [filteredSuggestions, setFilteredSuggestions] = useState([]);
    const [characterCounts, setCharacterCounts] = useState(new Map());
    const [allComics, setAllComics] = useState([]);
    const [timeline, setTimeline] = useState(() => timelineDefaults(comic, comic?.TITLE, []));
    const [issues, setIssues] = useState(comic ? comic.ISSUES : '');
    const [link, setLink] = useState(comic ? comic.LINK : '');
    const [coverArt, setCoverArt] = useState(comic ? comic.COVER_ART : null);
    const [era, setEra] = useState(comic ? comic.ERA : anchor ? anchor.ERA || '' : placement?.era || '');
    const [newEra, setNewEra] = useState('');
    const [existingEras, setExistingEras] = useState([]);
    const [showNewEraInput, setShowNewEraInput] = useState(false);
    const [rating, setRating] = useState(comic ? parseFloat(comic.RATING) || 0 : 0);
    const [pages, setPages] = useState(comic ? comic.PAGES || '' : '');
    const [cost, setCost] = useState(comic ? comic.COST || '' : '');
    const [isEvent, setIsEvent] = useState(comic ? comic.EVENT || false : false);
    const [isReading, setIsReading] = useState(comic ? comic.IsReading || false : false);
    const [isRead, setIsRead] = useState(comic ? comic.READ || false : false);

    // ----- Autofill from an Amazon link -----
    const [lookupUrl, setLookupUrl] = useState('');
    const [lookup, setLookup] = useState({ state: 'idle', message: '' });

    const runLookup = async (urlArg) => {
        const url = (typeof urlArg === 'string' ? urlArg : lookupUrl).trim();
        if (!url) return;
        setLookup({ state: 'loading', message: 'Reading Amazon…' });
        try {
            const response = await fetch('/api/comics/lookup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token && { Authorization: `Bearer ${token}` }),
                },
                body: JSON.stringify({ url }),
            });
            const data = await response.json().catch(() => ({}));
            if (response.status === 404) {
                throw new Error("The backend doesn't have autofill yet. Restart it (close the MCT Backend window and rerun start-dev.bat).");
            }
            if (response.status === 401 || response.status === 403) {
                throw new Error('Your login has expired. Log out and back in, then try again.');
            }
            if (!response.ok) throw new Error(data.message || `Lookup failed (${response.status}).`);

            const filled = [];
            const fill = (value, setter, label) => {
                if (value === undefined || value === null || value === '') return;
                setter(value);
                filled.push(label);
            };
            fill(data.TITLE, setTitle, 'title');
            fill(data.DESCRIPTION, setDescription, 'description');
            fill(data.ISSUES, setIssues, 'issues');
            fill(data.YEAR, setYear, 'year');
            fill(data.PAGES, setPages, 'pages');
            fill(data.COVER_ART, setCoverArt, 'cover');
            fill(data.LINK, setLink, 'link');
            if (data.HARDCOVER) {
                setHardcover(data.HARDCOVER === 'Hardcover');
                filled.push('format');
            }

            const missing = ['title', 'cover', 'description', 'year'].filter((f) => !filled.includes(f));
            setLookup({
                state: 'done',
                message: `Filled ${filled.join(', ')}${missing.length ? `. Couldn't find ${missing.join(', ')}.` : '.'} Pick an era and check it over.`,
            });
        } catch (error) {
            setLookup({ state: 'error', message: error.message });
        }
    };




    useEffect(() => {
        fetch('/api/comics')
            .then(response => response.json())
            .then(data => {
                const eras = [...new Set(data.map(comic => comic.ERA).filter(Boolean))];
                setExistingEras(eras);
                // the era list, in order and including eras with no books yet
                fetch('/api/eras')
                    .then(r => (r.ok ? r.json() : null))
                    .then(list => {
                        if (!Array.isArray(list)) return;
                        const names = list.map(e => e.NAME);
                        setExistingEras([...names, ...eras.filter(n => !names.includes(n))]);
                    })
                    .catch(() => {});

                const allCharacters = new Set();
                data.forEach(comic => {
                    if (comic.KEY_CHARACTERS) {
                        comic.KEY_CHARACTERS.forEach(character => allCharacters.add(character));
                    }
                });
                setExistingCharacters([...allCharacters]); // Store unique characters
                setCharacterCounts(countCharacters(data));
                setAllComics(Array.isArray(data) ? data : []);
            })
            .catch(error => console.error('Error fetching comics:', error));
    }, []);

    const handleStarClick = (starValue) => {
        setRating(starValue);
    };
    
    const handleStarDoubleClick = (starValue) => {
        setRating(starValue - 0.5);
    };
    
    

    const handleYearChange = (e) => {
        const input = e.target.value;
        if (/^\d{0,4}$/.test(input)) {
            setYear(input);
        }
    };

    const handleKeyCharacterInput = (e) => {
        const input = e.target.value;
        setKeyCharacterInput(input);

        if (input.length > 1) {
            const suggestions = existingCharacters.filter(char => char.toLowerCase().includes(input.toLowerCase()));
            setFilteredSuggestions(suggestions);
        } else {
            setFilteredSuggestions([]);
        }

        if (e.key === 'Enter' && keyCharacterInput.trim() !== '') {
            e.preventDefault();
            setKeyCharacters([...keyCharacters, keyCharacterInput.trim()]);
            setKeyCharacterInput('');
        }
    };

    // Until edited, the timeline section follows the title (so a new book that
    // matches a built-in key read shows it) and the loaded collection.
    useEffect(() => {
        setTimeline((t) => (t.touched ? t : timelineDefaults(comic, title, allComics)));
    }, [comic, title, allComics]);

    // Characters from the rest of the collection spotted in this book's text.
    const spotted = useMemo(
        () =>
            suggestCharacters(
                [title, description, issues].filter(Boolean).join('\n'),
                characterCounts,
                keyCharacters
            ),
        [title, description, issues, characterCounts, keyCharacters]
    );

    const removeKeyCharacter = (index) => {
        setKeyCharacters(keyCharacters.filter((_, i) => i !== index));
    };

    const handleAddNewEra = () => {
        if (newEra.trim() !== '') {
            setExistingEras([...existingEras, newEra]);
            setEra(newEra);
            setNewEra('');
            setShowNewEraInput(false);
        }
    };

    

    const handleAmazonLinkChange = (e) => {
        let input = e.target.value.trim();
    
        // Ensure input is a valid URL format
        if (input && !input.startsWith('http://') && !input.startsWith('https://')) {
            input = 'https://' + input;
        }
    
        setLink(input);
    };

    const handleIssuesChange = (e) => {
        let input = e.target.value;
    
        // Ensure it always starts with "Collects"
        if (!input.toLowerCase().startsWith("collects")) {
            input = "Collects " + input.replace(/^Collects\s*/, '');
        }
    
        setIssues(input);
    };

    const handleImageUpload = async (file) => {
        const formData = new FormData();
        formData.append('coverArt', file);
    
        const response = await fetch('/api/comics/upload', {
            method: 'POST',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            body: formData
        });
    
        if (!response.ok) {
            // Vercel answers an oversized upload itself, without our message
            const { message } = await response.json().catch(() => ({}));
            throw new Error(message || (response.status === 413 ? 'Covers must be under 4 MB.' : 'Cover upload failed.'));
        }
    
        const data = await response.json();
        return data.filePath; // Ensure this is returned correctly
    };
    
    

    const cyclePurchaseStatus = () => {
        const statuses = ['Not Purchased', 'Ordered', 'Pre-Ordered', 'Purchased'];
        const currentIndex = statuses.indexOf(purchaseStatus);
        setPurchaseStatus(statuses[(currentIndex + 1) % statuses.length]); // Cycle through statuses
    };
    
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!title || !year || !coverArt || (!era && !newEra && !anchor) || !description) {
            alert('Title, Year, Cover Art, Era, and Description are required!');
            return;
        }

        let filePath;
        try {
            filePath = coverArt && typeof coverArt !== 'string'
                ? await handleImageUpload(coverArt)
                : (typeof coverArt === 'string' && coverArt) || comic?.COVER_ART || '';
        } catch (error) {
            alert(error.message);
            return;
        }

        const comicData = {
            TITLE: title,
            PURCHASE_STATUS: purchaseStatus,
            HARDCOVER: hardcover ? 'Hardcover' : 'Paperback',
            DESCRIPTION: description,
            KEY_CHARACTERS: keyCharacters,
            COVER_ART: filePath, // Store uploaded image path
            YEAR: year,
            ERA: newEra || era,
            ...(anchor && { PLACE: { id: anchor._id, side: placement.side === 'before' ? 'before' : 'after' } }),
            LINK: link,
            ISSUES: issues,
            RATING: rating, // Include rating when saving
            PAGES: pages ? parseInt(pages) : null,
            COST: cost ? parseFloat(cost).toFixed(2) : null,
            EVENT: isEvent, // Store event status
            IsReading: isReading,
            READ: isRead,
            // Timeline settings are only saved once edited, so untouched
            // books keep following the built-in picks.
            ...(timeline.touched && {
                LEADS_TO: timeline.leadsTo,
                BEAT: {
                    on: timeline.beatOn && !!timeline.beatText.trim(),
                    label: timeline.beatLabel,
                    text: timeline.beatText,
                },
                ...(!isEvent && {
                    KEY_READ: {
                        on: timeline.keyOn,
                        saga: timeline.saga,
                        who: timeline.who,
                        blurb: timeline.blurb,
                    },
                }),
            }),
        };

        const response = await fetch(`/api/comics${comic?._id ? `/${comic._id}` : ''}`, {
            method: comic ? 'PUT' : 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(token && { Authorization: `Bearer ${token}` }),
            },
            body: JSON.stringify(comicData),
        });
    
        if (response.ok) {
            const savedComic = await response.json();
            onComicSaved(savedComic); // ✅ Updates the comics state in `ComicListDesktop.js`
            onClose(); // ✅ Closes the modal
        } else {
            console.error('Error saving comic');
        }

    };

    return (
        <div className="comic-modal-content">
            <div className={`autofill autofill--${lookup.state}`}>
                <label className="autofill-label" htmlFor="autofillUrl">
                    Autofill from Amazon
                </label>
                <div className="autofill-row">
                    <input
                        id="autofillUrl"
                        type="url"
                        className="field-input"
                        placeholder="Paste an Amazon link (or ISBN)"
                        value={lookupUrl}
                        onChange={(e) => setLookupUrl(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                runLookup();
                            }
                        }}
                        onPaste={(e) => {
                            // Pasting a link runs the lookup straight away.
                            const text = e.clipboardData.getData('text').trim();
                            if (/^https?:\/\//i.test(text)) {
                                e.preventDefault();
                                setLookupUrl(text);
                                runLookup(text);
                            }
                        }}
                        disabled={lookup.state === 'loading'}
                    />
                    <button
                        type="button"
                        className="btn btn--ink"
                        onClick={() => runLookup()}
                        disabled={lookup.state === 'loading' || !lookupUrl.trim()}
                    >
                        {lookup.state === 'loading' ? 'Looking…' : 'Autofill'}
                    </button>
                </div>
                {lookup.message && (
                    <p className="autofill-msg" role="status">
                        {lookup.message}
                    </p>
                )}
            </div>

            <div className="comic-modal-top-section">
                <div className="comic-cover-art-container">
                    <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setCoverArt(e.target.files[0])}
                        style={{ display: 'none' }}
                        id="coverUpload"
                    />
                    <label htmlFor="coverUpload">
                        <img
                            className="comic-cover-image"
                            src={coverArt && typeof coverArt !== 'string'
                                ? URL.createObjectURL(coverArt)
                                : coverSrc(coverArt)}
                            alt="Comic Cover"
                            loading="lazy"
                            style={{ cursor: 'pointer' }}
                        />
                    </label>
                </div>
                <div className="comic-modal-details">
                    <input
                        type="text"
                        className="comic-title-input"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Comic title"
                        aria-label="Title"
                    />
                    <input
                        type="text"
                        className="comic-year-input"
                        value={year}
                        onChange={handleYearChange}
                        placeholder="Year"
                        aria-label="Year"
                        inputMode="numeric"
                    />
                {/* Only show rating if editing an existing comic */}
                {comic && (
                    <div className="comic-rating-container">
                        <div className="star-rating-input">
                            {renderStars(rating).map((star, index) => (
                                <span
                                    key={index}
                                    onClick={() => handleStarClick(index + 1)}
                                    onDoubleClick={() => handleStarDoubleClick(index + 1)}
                                >
                                    {star}
                                </span>
                            ))}
                        </div>
                    </div>
                )}


                    <div className="comic-status-container">
                        <button type="button" title="Click to toggle" className={`tag tag--${hardcover ? 'hardcover' : 'paperback'}`} onClick={() => setHardcover(!hardcover)}>
                            {hardcover ? 'Hardcover' : 'Paperback'}
                        </button>
                        <button type="button" title="Click to cycle status" className={`tag tag--${slug(purchaseStatus || 'Not Purchased')}`} onClick={cyclePurchaseStatus}>
                            {purchaseStatus || 'Not Purchased'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Description */}
            <textarea
                className="comic-description-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What's this one about?"
                aria-label="Description"
            />

            {/* Key Characters & Era - Now Inline */}
            <div className="comic-key-era-container">
                {/* Key Characters */}
                <div className="comic-key-characters">
                    <label className="comic-label">Key characters</label>
                    {keyCharacters.length > 0 && (
                        <div className="key-character-tags">
                            {keyCharacters.map((character, index) => (
                                <span key={index} className="key-character-tag">
                                    {character}
                                    <button type="button" aria-label={`Remove ${character}`} onClick={() => removeKeyCharacter(index)}>&times;</button>
                                </span>
                            ))}
                        </div>
                    )}
                    {spotted.length > 0 && (
                        <div className="spotted">
                            <div className="spotted-head">
                                <span>Spotted in the description</span>
                                <button
                                    type="button"
                                    className="spotted-all"
                                    onClick={() => setKeyCharacters([...keyCharacters, ...spotted])}
                                >
                                    Add all
                                </button>
                            </div>
                            <div className="spotted-chips">
                                {spotted.map((name) => (
                                    <button
                                        key={name}
                                        type="button"
                                        className="spotted-chip"
                                        onClick={() => setKeyCharacters([...keyCharacters, name])}
                                    >
                                        + {name}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    {/* Input field with dropdown positioning logic */}
                    <div className="input-dropdown-container">
                        <input
                            type="text"
                            className="comic-key-input"
                            placeholder="Type and press Enter"
                            value={keyCharacterInput}
                            onChange={handleKeyCharacterInput}
                            onKeyDown={handleKeyCharacterInput}
                        />

                        {/* Suggestion dropdown appears dynamically below or above */}
                        {filteredSuggestions.length > 0 && (
                            <ul className="suggestions-dropdown">
                                {filteredSuggestions.map((suggestion, index) => (
                                    <li key={index} onClick={() => {
                                        setKeyCharacters([...keyCharacters, suggestion]);
                                        setKeyCharacterInput('');
                                        setFilteredSuggestions([]);
                                    }}>
                                        {suggestion}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

                {/* Era Dropdown + Add Button (Now Next to Key Characters) */}
                <div className="comic-era-section">
                    <label className="comic-label">Era</label>
                    {anchor ? (
                        <p className="comic-placement">
                            <strong>{anchor.ERA || 'Uncategorized'}</strong>
                            <span>
                                Goes {placement.side === 'before' ? 'right before' : 'right after'} “{anchor.TITLE}”
                            </span>
                        </p>
                    ) : (
                    <div className="comic-era-container">
                        <select
                            className="comic-dropdown"
                            value={era}
                            onChange={(e) => setEra(e.target.value)}
                        >
                            <option value="">Select Era</option>
                            {existingEras.map((eraOption, index) => (
                                <option key={index} value={eraOption}>{eraOption}</option>
                            ))}
                        </select>
                        <button type="button" aria-label="Add new era" className="comic-era-add-button" onClick={() => setShowNewEraInput(!showNewEraInput)}>＋</button>
                    </div>
                    )}
                    {!anchor && showNewEraInput && (
                        <div className="comic-new-era">
                            <input
                                type="text"
                                className="comic-era-input"
                                placeholder="Enter new era"
                                value={newEra}
                                onChange={(e) => setNewEra(e.target.value)}
                            />
                            <button type="button" aria-label="Save era" className="comic-era-save-button" onClick={handleAddNewEra}>✔</button>
                        </div>
                    )}
                </div>
            </div>


            {/* Issues & Amazon Link */}
            <div className="comic-input-container">
            <label className="comic-label">Issues collected</label>
                <input
                    type="text"
                    className="comic-input"
                    value={issues}
                    onChange={handleIssuesChange}
                    placeholder='Collects SERIES NAME (YEAR) #1-14 and #16 and OTHER SERIES (YEAR) #4'
                />
                 <label className="comic-label">Amazon link</label>
                <input
                    type="text"
                    className="comic-input"
                    value={link}
                    onChange={handleAmazonLinkChange}
                    placeholder="Enter a valid Amazon link (https://www.amazon.com/...)"
                />
            </div>
            <div className="comic-input-row">

            {/* Pages Input */}
            <div className="comic-input-container">
                <label className="comic-label">Pages</label>
                <input
                    type="number"
                    className="comic-input"
                    placeholder="Number of pages"
                    value={pages}
                    onChange={(e) => setPages(e.target.value)}
                    min="1"
                />
            </div>

            {/* Cost Input */}
            <div className="comic-input-container">
                <label className="comic-label">Cost ($)</label>
                <input
                    type="number"
                    className="comic-input"
                    placeholder="Cost in USD"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    min="0"
                    step="0.01"
                />
            </div>
            <div className="comic-boolean-toggle">
                        <label className="comic-event-label" htmlFor="readingToggle">Reading now</label>
                        <div className="toggle-switch">
                            <input
                                type="checkbox"
                                id="readingToggle"
                                className="toggle-checkbox"
                                checked={isReading}
                                onChange={() => setIsReading(!isReading)}
                            />
                            <label htmlFor="readingToggle" className="toggle-label"></label>
                        </div>
            </div>
            <div className="comic-boolean-toggle">
                        <label className="comic-event-label" htmlFor="readToggle">Read</label>
                        <div className="toggle-switch">
                            <input
                                type="checkbox"
                                id="readToggle"
                                className="toggle-checkbox"
                                checked={isRead}
                                onChange={() => setIsRead(!isRead)}
                            />
                            <label htmlFor="readToggle" className="toggle-label"></label>
                        </div>
            </div>
            <div className="comic-boolean-toggle">
                        <label className="comic-event-label" htmlFor="eventToggle">Event</label>
                        <div className="toggle-switch">
                            <input
                                type="checkbox"
                                id="eventToggle"
                                className="toggle-checkbox"
                                checked={isEvent}
                                onChange={() => setIsEvent(!isEvent)}
                            />
                            <label htmlFor="eventToggle" className="toggle-label"></label>
                        </div>
            </div>
        </div>


            <TimelineFields
                value={timeline}
                onChange={setTimeline}
                isEvent={isEvent}
                allComics={allComics}
                selfId={comic?._id}
            />

            <button type="button" className="btn btn--red btn--block comic-save-button" onClick={handleSubmit}>{comic ? 'Save changes' : 'Add to collection'}</button>
        </div>
    );
};

export default AddComic;
