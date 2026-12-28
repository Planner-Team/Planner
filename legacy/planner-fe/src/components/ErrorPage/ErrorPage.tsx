import { Result, ResultProps } from 'antd';
import { To, NavigateOptions, useNavigate } from 'react-router';
import Link from 'antd/es/typography/Link';
import { ReactNode, useEffect } from 'react';

interface ErrorPageProps extends ResultProps {
  to?: To;
  navigateOptions?: NavigateOptions;
  linkText?: ReactNode;
  setIsUnauthorized?: React.Dispatch<React.SetStateAction<boolean>>;
}

const ErrorPage: React.FC<ErrorPageProps> = (props) => {
  const { linkText, navigateOptions, to, setIsUnauthorized, ...rest } = props;

  useEffect(() => {
    if (!setIsUnauthorized) return;
    setIsUnauthorized(true);
  }, []);

  const navigate = useNavigate();

  return (
    <Result
      {...rest}
      extra={
        to ? (
          <Link
            onClick={() => navigate(to, navigateOptions)}
            className="back-btn"
          >
            {linkText || 'חזרה'}
          </Link>
        ) : null
      }
    />
  );
};

export default ErrorPage;
