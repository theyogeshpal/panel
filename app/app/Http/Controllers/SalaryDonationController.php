<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\Donation;
use App\Models\SalaryDonation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class SalaryDonationController extends Controller
{
    public function show(Employee $employee)
    {
        $logged_user = auth()->user();

        if (auth()->user()->can('view-details-employee') || auth()->user()->role_users_id == 3) {
            if (request()->ajax()) {
                $data = SalaryDonation::select(
                    'salary_donation.*',
                    'donation.name as donation_title'
                )
                    ->leftJoin('donation', 'salary_donation.donation_title', '=', 'donation.id')
                    ->where('salary_donation.employee_id', $employee->id)
                    ->orderByRaw('DATE_FORMAT(first_date, "%y-%m")')
                    ->get();

                return datatables()->of($data)
                    ->setRowId(function ($donation) {
                        return $donation->id;
                    })
                    ->addColumn('action', function ($data) {
                        if (auth()->user()->can('modify-details-employee') || auth()->user()->role_users_id == 3) {
                            $button = '<button type="button" name="edit" id="' . $data->id . '" class="donation_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                            $button .= '&nbsp;&nbsp;';
                            // $button .= '<button type="button" name="delete" id="' . $data->id . '" class="donation_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                            return $button;
                        }
                        return '';
                    })
                    ->rawColumns(['action'])
                    ->make(true);
            }

            // Don't include 'donation' here — you are fetching that in blade via DB::table()
            return view('employee.salary.donation.index', compact('employee'));
        }

        return response()->json(['success' => __('You are not authorized')]);
    }


    public function store(Request $request, Employee $employee)
	{
		if (auth()->user()->can('store-details-employee') || auth()->user()->role_users_id == 3) {
			$validator = Validator::make(
				$request->only(
					'month_year',
					'donation_title',
					'donation_amount',
					'donation_type'
				),
				[
					'month_year' => 'required',
					'donation_title' => 'required',
					'donation_amount' => 'required|numeric',
					'donation_type' => 'required',
				]
			);

			if ($validator->fails()) {
				return response()->json(['errors' => $validator->errors()->all()]);
			}

			$first_date = date('Y-m-d', strtotime('first day of ' . $request->month_year));

			$data = [];
			$data['month_year'] = $request->month_year;
			$data['first_date'] = $first_date;
			$data['donation_title'] = $request->donation_title;
			$data['employee_id'] = $employee->id;
			$data['donation_amount'] = $request->donation_amount;
			$data['donation_type'] = $request->donation_type;


			SalaryDonation::create($data);

			return response()->json(['success' => __('Data Added successfully.')]);
		}

		return response()->json(['success' => __('You are not authorized')]);
	}

    public function edit($id)
	{
		if (request()->ajax()) {
			$data = SalaryDonation::findOrFail($id);
			return response()->json(['data' => $data]);
		}
	}

    public function update(Request $request)
	{
		if (auth()->user()->can('modify-details-employee') || auth()->user()->role_users_id == 3) {
			$id = $request->hidden_id;

			$validator = Validator::make(
				$request->only(
					'month_year',
					'donation_title',
					'donation_amount',
					'donation_type'
				),
				[
					'month_year' => 'required',
					'donation_title' => 'required',
					'donation_amount' => 'required|numeric',
					'donation_type' => 'required',
				]
			);

			if ($validator->fails()) {
				return response()->json(['errors' => $validator->errors()->all()]);
			}

			$first_date = date('Y-m-d', strtotime('first day of ' . $request->month_year));

			$data = [];
			$data['month_year'] = $request->month_year;
			$data['first_date'] = $first_date;
			$data['donation_title'] =  $request->donation_title;
			$data['donation_amount'] = $request->donation_amount;
			$data['donation_type'] = $request->donation_type;

			SalaryDonation::whereId($id)->update($data);

			return response()->json(['success' => __('Data is successfully updated')]);
		}
		return response()->json(['success' => __('You are not authorized')]);
	}

    /**
	 * Remove the specified resource from storage.
	 *
	 * @param int $id
	 * @return \Illuminate\Http\Response
	 */
	public function destroy($id)
	{
		if (auth()->user()->can('modify-details-employee') || auth()->user()->role_users_id == 3) {

			SalaryDonation::whereId($id)->delete();

			return response()->json(['success' => __('Data is successfully deleted')]);
		}

		return response()->json(['success' => __('You are not authorized')]);
	}

}
