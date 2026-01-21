export async function register() {
    if (process.env.NEXT_RUNTIME === 'nodejs') {
        console.log('⏱️ Starting Demo Reset Timer (30 mins)...');

        // We need to dynamically import the logic to avoid build-time issues
        // because instrumentation runs in a specific context
        const { resetDemoData } = await import('./src/lib/reset-service');

        // Run reset immediately on start (optional, maybe not?)
        // await resetDemoData();

        // Set interval for 30 minutes (30 * 60 * 1000)
        setInterval(async () => {
            console.log('⏰ 30 Minutes Passed: Triggering Reset...');
            await resetDemoData();
        }, 30 * 60 * 1000);
    }
}
