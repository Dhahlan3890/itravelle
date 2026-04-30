from django.urls import path

from . import views

urlpatterns = [
    # Invoices
    path('invoices/', views.invoice_list),
    path('invoices/<int:pk>/', views.invoice_detail),
    path('invoices/<int:pk>/line-items/', views.invoice_line_items),
    path('invoices/<int:pk>/pdf/', views.invoice_pdf),

    # Payments
    path('payments/', views.payment_list),
    path('payments/<int:pk>/', views.payment_detail),
    path('payments/<int:pk>/allocations/', views.payment_allocations),

    # Payment requests
    path('payment-requests/', views.payment_request_list),
    path('payment-requests/<int:pk>/', views.payment_request_detail),
    path('payment-requests/<int:pk>/lines/', views.payment_request_lines),

    # Bank accounts + transactions
    path('bank-accounts/', views.bank_account_list),
    path('bank-accounts/<int:pk>/', views.bank_account_detail),
    path('bank-accounts/<int:pk>/transactions/', views.bank_transactions),

    # Ledger (read-only)
    path('ledger/', views.ledger_list),

    # Reports
    path('reports/running-balance/', views.report_running_balance),
    path('reports/profit-loss/', views.report_profit_loss),
    path('reports/client-statement/<int:client_id>/', views.report_client_statement),
]
