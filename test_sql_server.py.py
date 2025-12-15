import pyodbc

def test_sql_server_connection():
    try:
        # جرب أحد هذه الاتصالات
        connection_strings = [
            'DRIVER={ODBC Driver 17 for SQL Server};SERVER=(localdb)\\MSSQLLocalDB;Database=StudentAttendanceSystem;Trusted_Connection=yes;',
            'DRIVER={ODBC Driver 17 for SQL Server};SERVER=localhost\\SQLEXPRESS;Database=StudentAttendanceSystem;Trusted_Connection=yes;',
            'DRIVER={ODBC Driver 17 for SQL Server};SERVER=.;Database=StudentAttendanceSystem;Trusted_Connection=yes;'
        ]
        
        for conn_str in connection_strings:
            try:
                conn = pyodbc.connect(conn_str)
                print(f"✅ نجح الاتصال باستخدام: {conn_str}")
                conn.close()
                return True
            except Exception as e:
                print(f"❌ فشل الاتصال باستخدام {conn_str}: {e}")
        
        return False
    except Exception as e:
        print(f"❌ خطأ عام: {e}")
        return False

if __name__ == '__main__':
    test_sql_server_connection()