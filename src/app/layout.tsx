import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IAL PaperHub · 培生爱德思 A-Level 真题与答案速查下载站",
  description:
    "专为 Pearson Edexcel IAL 考生打造的高效历年真题与官方答案下载工具：按学科、Unit 单元与考试月（Jan / Jun / Oct）自动配对试题与答案，支持在线对照预览、个人试卷智能上传归类与 Cloudflare R2 边缘加速。",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var saved = localStorage.getItem('ial-theme');
                  if (saved === 'dark') {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-dvh antialiased selection:bg-indigo-200 selection:text-slate-900 dark:selection:bg-indigo-700 dark:selection:text-white">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
        >
          跳转到主内容
        </a>
        {children}
      </body>
    </html>
  );
}
