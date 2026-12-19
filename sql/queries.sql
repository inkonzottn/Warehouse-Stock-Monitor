-- 1.	Назви й ціни товарів, які є в продажу і коштують більше ніж 20, від найдорожчого.
SELECT
    ProductName,
    UnitPrice
FROM
    Products
WHERE
    Discontinued = 0
    AND UnitPrice > 20
ORDER BY
    UnitPrice DESC;

-- 2.  Назва товару і назва категорії для всіх товарів категорії Seafood.
SELECT
    p.ProductName, c.CategoryName
FROM
    Products as p
    JOIN Categories as c ON p.CategoryID = c.CategoryID
WHERE
    c.CategoryName = 'Seafood';

-- 3.  Назва товару, назва категорії, назва і країна постачальника для товарів, що потребують дозамовлення за правилом з розділу 3.
SELECT
    p.ProductName,
    c.CategoryName,
    s.CompanyName,
    s.Country
FROM
    Products as p
    JOIN Categories as c ON p.CategoryID = c.CategoryID
    JOIN Suppliers as s ON p.SupplierID = s.SupplierID
WHERE
    p.Discontinued = 0
    AND p.UnitsInStock <= p.ReorderLevel;