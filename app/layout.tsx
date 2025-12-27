import "./globals.css";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DataStreamProvider } from "@/components/data-stream-provider";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <SidebarProvider>
          <DataStreamProvider>
            {children}
          </DataStreamProvider>
        </SidebarProvider>
      </body>
    </html>
  );
}
