import { signInSchema, signUpSchema } from './schemas';

const valid = {
  email: 'jane@example.com',
  name: 'Jane Doe',
  password: 'Str0ng!Pass',
};

const errorsFor = (input: unknown) => {
  const result = signUpSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
};

describe('signUpSchema', () => {
  it('accepts a valid sign-up and trims email and name', () => {
    const result = signUpSchema.parse({
      ...valid,
      email: '  jane@example.com ',
      name: ' Jane Doe ',
    });
    expect(result).toEqual(valid);
  });

  it.each([
    ['not-an-email', 'email: Enter a valid email address'],
    ['', 'email: Email is required'],
  ])('rejects email %j', (email, expected) => {
    expect(errorsFor({ ...valid, email })).toContain(expected);
  });

  it('requires a name of at least 3 characters (after trimming)', () => {
    expect(errorsFor({ ...valid, name: ' Jo ' })).toContain(
      'name: Name must be at least 3 characters',
    );
    expect(errorsFor({ ...valid, name: 'Joe' })).toEqual([]);
  });

  it.each([
    ['Sh0rt!', 'At least 8 characters'],
    ['12345678!', 'At least one letter'],
    ['NoNumbers!', 'At least one number'],
    ['NoSpecial123', 'At least one special character'],
    ['Spaces 123a', 'At least one special character'], // whitespace is not a special character
  ])('rejects password %j (%s)', (password, rule) => {
    expect(errorsFor({ ...valid, password })).toContain(`password: ${rule}`);
  });

  it('accepts a password that meets every rule', () => {
    expect(errorsFor({ ...valid, password: 'a1!aaaaa' })).toEqual([]);
  });
});

describe('signInSchema', () => {
  it('only requires a password to be present', () => {
    expect(signInSchema.safeParse({ email: 'jane@example.com', password: 'x' }).success).toBe(true);
    expect(signInSchema.safeParse({ email: 'jane@example.com', password: '' }).success).toBe(false);
  });
});
