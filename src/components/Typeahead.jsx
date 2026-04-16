import { useState, useRef, useEffect, useCallback } from 'react';
import { debounce } from '../utils/debounce';

const suggestionLength = 5;

export default function Typeahead() {
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [highlightIndex, setHighlightIndex] = useState(null);
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState('');

  const abortControllerRef = useRef(null);

  // API call
  const fetchUsers = async (text) => {
    abortControllerRef.current = new AbortController();
    try {
      const res = await fetch(
        `https://api.github.com/search/users?per_page=${suggestionLength}&q=${text}`,
        { signal: abortControllerRef.current.signal }
      );

      const data = await res.json();
      setLoading(false);

      if (data.items?.length === 0) {
        setInfo('No results found');
      }

      setSuggestions(data.items || []);
    } catch (e) {
      if (e.name !== 'AbortError') {
        setInfo('API Error occurred');
      }
      setLoading(false);
    }
  };

  // debounce wrapper
  const debouncedFetch = useCallback(debounce(fetchUsers, 500), []);

  // input change
  const handleChange = (e) => {
    const value = e.target.value;
    setInput(value);
    setInfo('');
    setHighlightIndex(null);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
 
    if (value === '') {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    debouncedFetch(value);
  };

  // keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && highlightIndex !== null) {
      setInput(suggestions[highlightIndex].login);
      setSuggestions([]);
      return;
    }

    if (e.key === 'ArrowDown') {
      setHighlightIndex((prev) => {
        if (prev === null) return 0;
        if (prev + 1 >= suggestions.length) return null;
        return prev + 1;
      });
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((prev) => {
        if (prev === null) return suggestions.length - 1;
        if (prev - 1 < 0) return null;
        return prev - 1;
      });
    }
  };

  // update input when navigating
  useEffect(() => {
    if (highlightIndex !== null) {
      setInput(suggestions[highlightIndex]?.login || '');
    }
  }, [highlightIndex]);

  return (
    <div className="container text-center">
      <p>Use up & down arrows to navigate on suggestions</p>

      <input
        type="search"
        value={input}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder="Search for github username"
      />

      {loading && <div className="loader"></div>}

      {info && <div>{info}</div>}

      <ul className="suggestions">
        {suggestions.map((user, index) => (
          <li
            key={user.id}
            className={index === highlightIndex ? 'highlight' : ''}
            onClick={() => {
              setInput(user.login);
              setSuggestions([]);
            }}
          >
            {user.login}
          </li>
        ))}
      </ul>
    </div>
  );
}
