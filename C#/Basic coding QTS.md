Notes are prepared by Harshal Dhake

# C# Basic Coding Interview Questions & Answers (3 Years Experience)

## Table of Contents

* [Basic Coding Questions (Q1–Q20)](#basic-coding-questions)

* [C# Pattern Programs (Interview-Focused)](#c-pattern-programs-interview-focused)

## Basic Coding Questions

### 1. Reverse a String (Without Using Built-in Functions)

```
string input = "hello";
string result = "";

for (int i = input.Length - 1; i >= 0; i--)
{
    result += input[i];
}

Console.WriteLine(result);

```

### 2. Check Whether a Number Is Palindrome

```
int num = 121, temp = num, rev = 0;

while (temp > 0)
{
    rev = rev * 10 + temp % 10;
    temp /= 10;
}

Console.WriteLine(num == rev ? "Palindrome" : "Not Palindrome");

```

### 3. Find Factorial of a Number

```
int num = 5;
int fact = 1;

for (int i = 1; i <= num; i++)
{
    fact *= i;
}

Console.WriteLine(fact);

```

### 4. Fibonacci Series up to N Terms

```
int n = 5, a = 0, b = 1;
Console.Write(a + " " + b + " ");

for (int i = 2; i < n; i++)
{
    int c = a + b;
    Console.Write(c + " ");
    a = b;
    b = c;
}

```

### 5. Check Whether a Number Is Prime

```
int num = 7;
bool isPrime = true;

for (int i = 2; i <= num / 2; i++)
{
    if (num % i == 0)
    {
        isPrime = false;
        break;
    }
}

Console.WriteLine(isPrime ? "Prime" : "Not Prime");

```

### 6. Find Largest and Smallest Number in an Array

```
int[] arr = { 3, 7, 1, 9, 2 };
int min = arr[0], max = arr[0];

for (int i = 1; i < arr.Length; i++)
{
    if (arr[i] > max) max = arr[i];
    if (arr[i] < min) min = arr[i];
}

Console.WriteLine($"Max: {max}, Min: {min}");

```

### 7. Find Duplicate Elements in an Array

```
int[] arr = { 1, 2, 3, 2, 4, 1 };

for (int i = 0; i < arr.Length; i++)
{
    for (int j = i + 1; j < arr.Length; j++)
    {
        if (arr[i] == arr[j])
        {
            Console.WriteLine(arr[i]);
            break;
        }
    }
}

```

### 8. Remove Duplicate Characters from a String

```
string input = "programming";
string result = "";

foreach (char c in input)
{
    if (!result.Contains(c))
    {
        result += c;
    }
}

Console.WriteLine(result);

```

### 9. Count Vowels and Consonants in a String

```
string str = "hello";
int vowels = 0, consonants = 0;

foreach (char c in str.ToLower())
{
    if (c >= 'a' && c <= 'z')
    {
        if ("aeiou".Contains(c))
            vowels++;
        else
            consonants++;
    }
}

Console.WriteLine($"Vowels: {vowels}, Consonants: {consonants}");

```

### 10. Swap Two Numbers Without Using Third Variable

```
int a = 5, b = 10;
a = a + b;
b = a - b;
a = a - b;

Console.WriteLine($"a = {a}, b = {b}");

```

### 11. Find Sum of Digits of a Number

```
int num = 123, sum = 0;

while (num > 0)
{
    sum += num % 10;
    num /= 10;
}

Console.WriteLine(sum);

```

### 12. Check Leap Year

```
int year = 2024;

if ((year % 4 == 0 && year % 100 != 0) || year % 400 == 0)
    Console.WriteLine("Leap Year");
else
    Console.WriteLine("Not Leap Year");

```

### 13. Sort an Array Without Using Built-in Sort

```
int[] arr = { 4, 2, 7, 1 };

for (int i = 0; i < arr.Length; i++)
{
    for (int j = i + 1; j < arr.Length; j++)
    {
        if (arr[i] > arr[j])
        {
            int temp = arr[i];
            arr[i] = arr[j];
            arr[j] = temp;
        }
    }
}

foreach (int n in arr)
    Console.Write(n + " ");

```

### 14. Find Second Largest Number in an Array

```
int[] arr = { 10, 20, 5, 40 };
int first = int.MinValue, second = int.MinValue;

foreach (int n in arr)
{
    if (n > first)
    {
        second = first;
        first = n;
    }
    else if (n > second && n != first)
    {
        second = n;
    }
}

Console.WriteLine(second);

```

### 15. Reverse an Integer Number

```
int num = 456, rev = 0;

while (num > 0)
{
    rev = rev * 10 + num % 10;
    num /= 10;
}

Console.WriteLine(rev);

```

### 16. Count Frequency of Each Character in a String

```
string str = "hello";

for (int i = 0; i < str.Length; i++)
{
    int count = 1;
    bool visited = false;

    for (int j = i - 1; j >= 0; j--)
        if (str[i] == str[j])
            visited = true;

    if (visited) continue;

    for (int j = i + 1; j < str.Length; j++)
        if (str[i] == str[j])
            count++;

    Console.WriteLine($"{str[i]} : {count}");
}

```

### 17. Check Whether Two Strings Are Anagrams

```
string s1 = "listen", s2 = "silent";

if (s1.Length != s2.Length)
{
    Console.WriteLine("Not Anagram");
    return;
}

int count = 0;
for (int i = 0; i < s1.Length; i++)
{
    for (int j = 0; j < s2.Length; j++)
    {
        if (s1[i] == s2[j])
        {
            count++;
            break;
        }
    }
}

Console.WriteLine(count == s1.Length ? "Anagram" : "Not Anagram");

```

### 18. Find Missing Number in an Array (1 to N)

```
int[] arr = { 1, 2, 4, 5 };
int n = 5;
int total = n * (n + 1) / 2;
int sum = 0;

foreach (int num in arr)
    sum += num;

Console.WriteLine(total - sum);

```

### 19. Print Pyramid Pattern

```
int rows = 4;

for (int i = 1; i <= rows; i++)
{
    for (int j = i; j < rows; j++)
        Console.Write(" ");

    for (int k = 1; k <= (2 * i - 1); k++)
        Console.Write("*");

    Console.WriteLine();
}

```

### 20. Count Number of Words in a Sentence

```
string str = "I love C Sharp";
int count = 1;

for (int i = 0; i < str.Length; i++)
{
    if (str[i] == ' ')
        count++;
}

Console.WriteLine(count);

```

## C# Pattern Programs (Interview-Focused)

### 1. Right-Angled Triangle Star Pattern

#### Output

```
*
**
***
****
*****

```

#### Code

```
int rows = 5;

for (int i = 1; i <= rows; i++)
{
    for (int j = 1; j <= i; j++)
    {
        Console.Write("*");
    }
    Console.WriteLine();
}

```

### 2. Inverted Right-Angled Triangle

#### Output

```
*****
****
***
**
*

```

#### Code

```
int rows = 5;

for (int i = rows; i >= 1; i--)
{
    for (int j = 1; j <= i; j++)
    {
        Console.Write("*");
    }
    Console.WriteLine();
}

```

### 3. Pyramid Star Pattern

#### Output

```
   *
  ***
 *****
*******

```

#### Code

```
int rows = 4;

for (int i = 1; i <= rows; i++)
{
    for (int space = i; space < rows; space++)
    {
        Console.Write(" ");
    }

    for (int star = 1; star <= (2 * i - 1); star++)
    {
        Console.Write("*");
    }

    Console.WriteLine();
}

```

### 4. Number Triangle Pattern

#### Output

```
1
12
123
1234

```

#### Code

```
int rows = 4;

for (int i = 1; i <= rows; i++)
{
    for (int j = 1; j <= i; j++)
    {
        Console.Write(j);
    }
    Console.WriteLine();
}

```

### 5. Floyd's Triangle

#### Output

```
1
2 3
4 5 6
7 8 9 10

```

#### Code

```
int rows = 4;
int num = 1;

for (int i = 1; i <= rows; i++)
{
    for (int j = 1; j <= i; j++)
    {
        Console.Write(num + " ");
        num++;
    }
    Console.WriteLine();
}

```