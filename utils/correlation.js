export function extractRequestVerificationToken(response) {
  const token = response
    .html()
    .find('input[name="__RequestVerificationToken"]')
    .first()
    .attr('value');

  if (!token) {
    throw new Error('Register form did not contain a verification token');
  }

  return token;
}
