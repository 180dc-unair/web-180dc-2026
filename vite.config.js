import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import { bunny } from 'laravel-vite-plugin/fonts';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';

/**
 * Pengelompokan vendor berdasarkan siapa yang memakainya. Entri hanya mengimpor chunk yang ia butuhkan
 * secara statis: `charts` dan `editor` hanya dipakai panel admin, `three` dimuat malas lewat import()
 * di hero, dan `forms` hanya oleh halaman auth.
 *
 * Grup admin-only memakai `includeDependenciesRecursively: false`. Tanpa itu Rolldown memasukkan
 * seluruh dependensi modul ke grupnya (recharts membawa Redux, tiptap membawa pustaka bersama), sehingga
 * entri yang butuh Redux ikut menyeret chunk `charts` ke setiap halaman publik (terukur 105 + 122 KB gzip).
 * Prioritas grup bersama lebih tinggi agar paket bersama tetap berada di chunk-nya sendiri.
 */
const nodeModule = (names) => new RegExp(`node_modules[\\\\/](?:${names.join('|')})[\\\\/]`);

const codeSplitting = {
    groups: [
        { name: 'three', test: nodeModule(['three']), priority: 100 },
        { name: 'react', test: nodeModule(['react', 'react-dom', 'scheduler']), priority: 90 },
        { name: 'state', test: nodeModule(['@reduxjs[\\\\/]toolkit', 'react-redux', 'redux', 'redux-thunk', 'immer', 'reselect', 'use-sync-external-store']), priority: 85 },
        { name: 'inertia', test: nodeModule(['@inertiajs[\\\\/][^\\\\/]+', 'laravel-precognition']), priority: 80 },
        { name: 'tanstack', test: nodeModule(['@tanstack[\\\\/][^\\\\/]+']), priority: 80 },
        { name: 'gsap', test: nodeModule(['gsap']), priority: 80 },
        { name: 'icons', test: nodeModule(['lucide-react']), priority: 80 },
        { name: 'ui', test: nodeModule(['@base-ui[\\\\/][^\\\\/]+', '@floating-ui[\\\\/][^\\\\/]+']), priority: 80 },
        { name: 'sanitize', test: nodeModule(['dompurify']), priority: 80 },
        // Dipakai `cn()` di seluruh aplikasi dan juga oleh recharts; tanpa grup sendiri clsx tertelan ke `charts`.
        { name: 'utils', test: nodeModule(['clsx', 'tailwind-merge', 'class-variance-authority']), priority: 80 },
        { name: 'forms', test: nodeModule(['zod', 'react-hook-form', '@hookform[\\\\/][^\\\\/]+']), priority: 70, includeDependenciesRecursively: false },
        {
            name: 'charts',
            test: nodeModule(['recharts', 'd3-[^\\\\/]+', 'victory-vendor', 'es-toolkit', 'decimal\\.js-light', 'internmap', 'react-smooth', 'recharts-scale']),
            priority: 70,
            includeDependenciesRecursively: false,
        },
        {
            name: 'editor',
            test: nodeModule(['@tiptap[\\\\/][^\\\\/]+', 'prosemirror-[^\\\\/]+', 'linkifyjs', 'orderedmap', 'rope-sequence', 'w3c-keyname', 'crelt']),
            priority: 70,
            includeDependenciesRecursively: false,
        },
        { name: 'vendor', test: /node_modules/, priority: 1 },
    ],
};

export default defineConfig({
    server: {
        host: '0.0.0.0',
        port: 5173,
        hmr: {
            host: 'localhost',
            port: 5173,
        },
        watch: {
            ignored: ['**/storage/framework/views/**'],
        },
    },
    resolve: {
        alias: {
            '@': path.resolve(__dirname, 'resources/js'),
        },
    },
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            refresh: true,
            fonts: [
                bunny('Instrument Sans', {
                    weights: [400, 500, 600],
                }),
            ],
        }),
        tailwindcss(),
        react(),
    ],
    build: {
        rolldownOptions: {
            output: {
                codeSplitting,
                strictExecutionOrder: true,
            },
        },
    },
});
