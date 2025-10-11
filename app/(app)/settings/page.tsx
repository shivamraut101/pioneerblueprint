import LanguagePreferencesSection from "@/components/settings/LanguagePreferencesSection";
import ProfileSection from "@/components/settings/ProfileSection";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export default function SettingsPage() {
    return (
        <div className="bg-[#050816] min-h-screen text-[#e5e7eb] flex items-center justify-center p-4 sm:p-6 md:p-8">
            <div className="w-full max-w-2xl bg-[#0d1321]/80 backdrop-blur-lg rounded-xl shadow-lg border border-[#1f2a44] p-6 sm:p-8">
                <h1 className="text-3xl sm:text-4xl font-extrabold text-white mb-8 text-center tracking-tight">
                    Settings
                </h1>
                <Tabs defaultValue="profile" className="w-full">
                    <TabsList className="flex justify-center mb-8 gap-2 bg-[#1f2a44]/50 rounded-lg p-1">
                        <TabsTrigger
                            value="profile"
                            className="flex-1 py-2 px-4 text-sm sm:text-base font-medium text-[#e5e7eb] rounded-md hover:bg-[#3b82f6]/20 hover:text-white focus:outline-none focus:ring-2 focus:ring-[#3b82f6] focus:ring-offset-2 focus:ring-offset-[#0d1321] transition-colors data-[state=active]:bg-[#3b82f6] data-[state=active]:text-white"
                        >
                            Profile
                        </TabsTrigger>
                        <TabsTrigger
                            value="language"
                            className="flex-1 py-2 px-4 text-sm sm:text-base font-medium text-[#e5e7eb] rounded-md hover:bg-[#3b82f6]/20 hover:text-white focus:outline-none focus:ring-2 focus:ring-[#3b82f6] focus:ring-offset-2 focus:ring-offset-[#0d1321] transition-colors data-[state=active]:bg-[#3b82f6] data-[state=active]:text-white"
                        >
                            Language & Audience
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="profile" className="mt-4">
                        <ProfileSection />
                    </TabsContent>
                    <TabsContent value="language" className="mt-4">
                        <LanguagePreferencesSection />
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}