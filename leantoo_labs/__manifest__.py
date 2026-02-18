{
    'name': 'LeanToo Labs',
    'version': '19.0.1.0.1',
    'summary': 'A collection of experimental HTML/JS applications.',
    'category': 'Technical',
    'author': 'LeanToo Consulting, LLC',
    'license': 'LGPL-3',
    'depends': ['website'],
    'data': [
        'views/html_templates.xml',
    ],
    'assets': {
        'leantoo_labs.common_assets': [
            '/leantoo_labs/static/lib/bootstrap-icons.css',
            '/leantoo_labs/static/lib/js/_.js',
        ],
        'leantoo_labs.sudoku_assets': [
            '/leantoo_labs/static/src/css/sudoku.scss',
            '/leantoo_labs/static/lib/js/sudoku.js',
        ],
    },
    'installable': True,
    'application': True,
}