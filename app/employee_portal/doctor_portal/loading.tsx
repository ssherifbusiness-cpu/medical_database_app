export default function Loading() {
    return (
        <div className="page-loading" role="status">
            <div className="loading-track">
                <div className="loading-bar" />
            </div>

            <h2>Loading Doctor Portal...</h2>
            <p>Please wait while your information loads.</p>
        </div>
    );
}
