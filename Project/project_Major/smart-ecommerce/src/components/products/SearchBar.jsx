const SearchBar = ({ search, setSearch }) => {
  return (
    <div className="mb-8">

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        type="search" aria-label="Search products" maxLength={100}
        placeholder="Search Products..."
        className="w-full border rounded-xl px-5 py-3"
      />

    </div>
  );
};

export default SearchBar;