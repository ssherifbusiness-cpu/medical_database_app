export default function Loading() {
    return (
        <div className="page-loading" role="status">
            <div className="loading-track">
                <div className="loading-bar" />
            </div>

            <h2>Loading...</h2>
            <p>Please wait while the page loads.</p>
        </div>
    );
}