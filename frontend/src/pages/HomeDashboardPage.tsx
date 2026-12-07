/**
 * @file HomeDashboardPage.tsx
 * @description Landing and dashboard page displaying community leaderboards, quick-start play button, and featured user creations.
 */

import { Link } from "react-router-dom";

interface DashboardLinkProps {
    title: string;
    description: string;
    path: string;
}

function DashboardLink({ title, description, path }: DashboardLinkProps) {
    return (
        <Link
            to={path}
            className="block rounded-lg border border-slate-700 bg-slate-900 p-6 transition hover:border-yellow-400 hover:bg-slate-800"
        >
            <h2 className="mb-2 text-xl font-bold text-yellow-400">
                {title}
            </h2>

            <p className="text-sm text-slate-400">
                {description}
            </p>

            <p className="mt-4 text-sm font-bold text-white">
                Explore →
            </p>
        </Link>
    );
}

export default function HomeDashboardPage() {
    return (
        <main className="min-h-screen bg-black px-6 py-10 text-white">
            <div className="mx-auto max-w-6xl">

                {/* Welcome section */}
                <section className="mb-10">
                    <h1 className="text-4xl font-bold text-yellow-400">
                        Welcome to Rat King
                    </h1>

                    <p className="mt-3 max-w-2xl text-slate-400">
                        Enter the world of Rat King, begin your journey,
                        customize your experience, and connect with the community.
                    </p>
                </section>

                {/* Game navigation */}
                <section className="mb-10">
                    <h2 className="mb-5 text-2xl font-bold">
                        Your Game
                    </h2>

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <DashboardLink
                            title="Start a New Journey"
                            description="Begin a new adventure and build your character."
                            path="/new-journey"
                        />

                        <DashboardLink
                            title="Continue Journey"
                            description="Return to an existing adventure and continue playing."
                            path="/continue-journey"
                        />

                        <DashboardLink
                            title="Grand Mutator"
                            description="Explore custom game modifications and gameplay options."
                            path="/grand-mutator"
                        />

                        <DashboardLink
                            title="Leaderboard"
                            description="See how you compare with other players."
                            path="/leaderboard"
                        />
                    </div>
                </section>

                {/* Community navigation */}
                <section className="mb-10">
                    <h2 className="mb-5 text-2xl font-bold">
                        Community
                    </h2>

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <DashboardLink
                            title="Community Forum"
                            description="Join discussions, share ideas, and interact with other players."
                            path="/forum"
                        />

                        <DashboardLink
                            title="Game Options"
                            description="Customize your application settings and preferences."
                            path="/options"
                        />
                    </div>
                </section>

                {/* Footer message */}
                <section className="border-t border-slate-800 pt-6">
                    <p className="text-center text-sm text-slate-500">
                        Build your journey. Discover new possibilities. Welcome to Rat King.
                    </p>
                </section>

            </div>
        </main>
    );
}
