from app import app, db, create_admin_user, College, Department, Level

def initialize_database():
    """
    Drops all existing tables, creates new ones based on the models,
    and seeds the database with initial required data.
    """
    with app.app_context():
        print("Dropping all database tables...")
        db.drop_all()
        print("Creating all database tables...")
        db.create_all()
        print("Tables created successfully.")

        print("Seeding initial data...")

        # Create a default College if none exist
        if not College.query.first():
            default_college = College(name="كلية الهندسة وتقنية المعلومات")
            db.session.add(default_college)
            db.session.commit()
            print("- Default college created.")

        # Create a default Department if none exist
        if not Department.query.first():
            # Assumes the first college has an ID of 1
            default_dept = Department(name="قسم تقنية المعلومات", college_id=1)
            db.session.add(default_dept)
            db.session.commit()
            print("- Default department created.")

        # Create default Levels if none exist
        if not Level.query.first():
            levels = [
                Level(level_name="المستوى الأول", level_number=1),
                Level(level_name="المستوى الثاني", level_number=2),
                Level(level_name="المستوى الثالث", level_number=3),
                Level(level_name="المستوى الرابع", level_number=4),
            ]
            db.session.bulk_save_objects(levels)
            db.session.commit()
            print("- Default levels created.")

        # Create the default admin user
        create_admin_user()
        print("- Default admin user created/verified.")

        print("\nDatabase initialization complete.")

if __name__ == '__main__':
    initialize_database()
