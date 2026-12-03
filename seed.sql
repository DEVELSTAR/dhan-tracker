-- Dhan Tracker Dummy Seed Data
SET NAMES utf8mb4;

TRUNCATE TABLE categories;
TRUNCATE TABLE common_items;
TRUNCATE TABLE expenses;
TRUNCATE TABLE incomes;

INSERT INTO categories (name, sort_order) VALUES
  ('Food', 1),
  ('Domestic', 2),
  ('Special', 3),
  ('Family', 4),
  ('Bills', 5),
  ('Travel', 6),
  ('Other', 7);

INSERT INTO common_items (name, default_price, quantity, category, emoji, sort_order) VALUES
  ('Milk', 30.00, '500 ml', 'Food', '🥛', 1),
  ('Curd / Dahi', 20.00, '250 gm', 'Food', '🥣', 2),
  ('Tomatoes', 25.00, '500 gm', 'Food', '🍅', 3),
  ('Potatoes', 30.00, '1 kg', 'Food', '🥔', 4),
  ('Onions', 40.00, '1 kg', 'Food', '🧅', 5),
  ('Rice', 60.00, '1 kg', 'Food', '🍚', 6),
  ('Eggs', 48.00, '6 pcs', 'Food', '🥚', 7),
  ('Bread', 35.00, '1 pack', 'Food', '🍞', 8),
  ('Bananas', 40.00, '6 pcs', 'Food', '🍌', 9),
  ('Drinking Water', 20.00, '20 L', 'Domestic', '💧', 10),
  ('Detergent', 75.00, '500 gm', 'Domestic', '🧼', 11),
  ('Cooking Oil', 130.00, '1 L', 'Food', '🫗', 12),
  ('Tea / Coffee', 50.00, '100 gm', 'Food', '☕', 13),
  ('Auto / Metro', 50.00, '', 'Travel', '🛺', 14),
  ('Mobile Recharge', 299.00, '1 month', 'Bills', '📱', 15),
  ('Room Rent', 12000.00, '1 month', 'Bills', '🏢', 16);

INSERT INTO expenses (item, price, date, quantity, category, notes) VALUES
  ('Milk', 30.00, CURDATE(), '500 ml', 'Food', ''),
  ('Bread', 35.00, CURDATE(), '1 pack', 'Food', ''),
  ('Eggs', 48.00, CURDATE(), '6 pcs', 'Food', ''),
  ('Milk', 30.00, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '500 ml', 'Food', ''),
  ('Tomatoes', 25.00, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '500 gm', 'Food', ''),
  ('Auto / Metro', 60.00, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '', 'Travel', ''),
  ('Room Rent', 12000.00, DATE_FORMAT(CURDATE(), '%Y-%m-01'), '1 month', 'Bills', 'Monthly rent'),
  ('Mobile Recharge', 299.00, DATE_SUB(CURDATE(), INTERVAL 5 DAY), '1 month', 'Bills', ''),
  ('Rice', 60.00, DATE_SUB(CURDATE(), INTERVAL 8 DAY), '1 kg', 'Food', ''),
  ('Cooking Oil', 130.00, DATE_SUB(CURDATE(), INTERVAL 12 DAY), '1 L', 'Food', ''),
  ('Detergent', 75.00, DATE_SUB(CURDATE(), INTERVAL 35 DAY), '500 gm', 'Domestic', ''),
  ('Room Rent', 12000.00, DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 1 MONTH), '%Y-%m-01'), '1 month', 'Bills', 'Previous month rent'),
  ('Potatoes', 30.00, DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 1 MONTH), '%Y-%m-10'), '1 kg', 'Food', ''),
  ('Room Rent', 12000.00, DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 2 MONTH), '%Y-%m-01'), '1 month', 'Bills', '2 months ago rent');

INSERT INTO incomes (source, type, amount, date, notes) VALUES
  ('Monthly Salary', 'salary', 50000.00, DATE_FORMAT(CURDATE(), '%Y-%m-01'), 'Current month salary'),
  ('Freelance Project', 'other', 8000.00, DATE_FORMAT(CURDATE(), '%Y-%m-05'), 'Side project'),
  ('Monthly Salary', 'salary', 50000.00, DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 1 MONTH), '%Y-%m-01'), 'Last month salary'),
  ('Monthly Salary', 'salary', 50000.00, DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 2 MONTH), '%Y-%m-01'), '2 months ago salary');
