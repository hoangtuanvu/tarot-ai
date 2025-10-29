module.exports = {
    content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
    theme: {
        extend: {
            colors: {
                cream: '#f9f5f1',
                'soft-cyan': '#d9f2f3',
                'soft-violet': '#e6dff0',
                'muted-gray': '#7a7a7a'
            },
            boxShadow: {
                'soft-lg': '0 10px 30px rgba(18,18,18,0.06)',
                'soft-sm': '0 6px 18px rgba(18,18,18,0.05)'
            },
            borderRadius: {
                '3xl': '24px'
            }
        }
    },
    plugins: []
}
