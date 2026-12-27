import { ActivatedRoute, Params } from '@angular/router';

export const getTypedRouteParams = <T = Params>(
  activatedRoute: ActivatedRoute
): T => {
  return getTypedParams<T>(activatedRoute.snapshot.params);
};

export const getTypedQueryParams = <T = Params>(
  activatedRoute: ActivatedRoute
): T => {
  return getTypedParams<T>(activatedRoute.snapshot.queryParams);
};

export const getTypedParams = <T = Params>(params: Params): T => {
  return params as T;
};

type TypedParamGetter = {
  <T = string>(param: string): T | undefined;
  <T>(param: string, fallback: T): T;
};

export const parseTypedParam: TypedParamGetter = <T = string>(
  param: string,
  fallback?: T
) => {
  const value = param ? JSON.parse(param) : undefined;
  return value ?? fallback;
};
